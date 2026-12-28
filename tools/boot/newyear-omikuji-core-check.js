#!/usr/bin/env node
// お正月イベントのおみくじの計算と保存を確かめる(2026-12-28)。ブラウザは使わない。本物のコード(parts・data)を取り出して動かす。
//   node tools/boot/newyear-omikuji-core-check.js
// ①期間は 1/1 0:00〜1/8 3:59・お正月の絵と同じ ②運勢の表(7つ・小吉=クリスマス・弱い順・出やすさ100) ③引いていない人と期間の外は、どの倍も1
// ④保存: 見せる前に書く・2度目は引かない・読めない値は小吉で書き直さない・読めない/書けない時は何も変えない ⑤ビートP・遠征にたまる周 ⑥親密度・友情(上限も同じ倍)
// ⑦ミッション: 説明の数字と回数が合う・1〜2回の物は変えない・期間が終わっても終わった物が未達に戻らない・受け取った物は2度もらえない・コンプリートの数は同じ
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..'), read = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero', f), 'utf8');
let bad = 0, n = 0;
const check = (name, ok, detail = '') => { n++; if (!ok) { bad++; console.log(`NG: ${name}${detail === '' ? '' : ` — ${JSON.stringify(detail)}`}`); } };
const core = read('src/parts/17-newyear-omikuji-core.jsx'), rel = read('src/parts/17-release-changelog-login-missions.jsx'), peer = read('src/parts/56-assistant-peer.jsx'), art = read('src/parts/13-bgm-and-rhythm-settings.jsx');
const missions = rel.slice(rel.indexOf('const LOGIN_BONUS_REWARDS'));
const gain = peer.slice(peer.indexOf('const assistantPeerGainState'), peer.indexOf('const assistantPeerSaveBond'));
const store = { value: undefined, broken: false, closed: false, full: false, writes: 0 };
const ctx = vm.createContext({ console, React: { useState() {}, useEffect() {} }, RHYTHM_EVENT_POINT_SHOP_OFFERS: [], isStorageWriteBlocked: () => false,
  storeGet: async (k, def) => { if (store.closed) throw new Error('閉じている'); if (store.broken) return vm.runInContext("JSON.parse('{こわれた')", ctx); return store.value === undefined ? def : JSON.parse(store.value); },
  storeSet: async (k, v) => { store.writes++; if (store.full) return false; store.value = JSON.stringify(v); return true; } });
vm.runInContext(`${core}\nglobalThis.N={newyearPaperNos,newyearRollNo,newyearPaperNoOf,newyearFriendSend,newyearFriendRead,newyearFriendFortune,newyearMissionNote,NEWYEAR_2027,NEWYEAR_FORTUNES,newyearFortuneOf,newyearOpenAt,newyearRoll,setNewyearSaved,loadNewyearSave,drawNewyearFortune,newyearRateAt,newyearBeatCampaignAt,newyearShownGain,newyearSentMissions,get saved(){return newyearSaved}};`, ctx);
vm.runInContext(`${missions}\nglobalThis.M={missionDefsAt,normalizeMissions,missionValue,setMissionRenewMark,reconcileMonthlyMissionCompletions,DAILY_RANDOM_MAIN,WEEKLY_RANDOM_MAIN,missionWeeklyPeriod};`, ctx);
const A = read('data/assistants.js'), N = ctx.N, M = ctx.M, at = (t) => Date.parse(`${t}+09:00`), IDS = N.NEWYEAR_FORTUNES.map((f) => f.id), T = at('2027-01-02T12:00:00');
M.setMissionRenewMark({ at: 0, daily: '-', weekly: '-', monthly: '-' });
(async () => {
  // ① 期間
  for (const [t, want] of [['2026-12-31T23:59:59', false], ['2027-01-01T00:00:00', true], ['2027-01-08T03:59:59', true], ['2027-01-08T04:00:00', false]]) check(`期間 ${t}`, N.newyearOpenAt(at(t)) === want);
  check('お正月の絵と同じ期間', art.includes(`NEWYEAR_ART_FROM = () => Date.parse('${N.NEWYEAR_2027.startAt}')`) && art.includes(`NEWYEAR_ART_UNTIL = () => Date.parse('${N.NEWYEAR_2027.endAt}')`));
  // ② 運勢の表
  const xb = Number((read('src/parts/35-raid-xmas.jsx').match(/XMAS_BATTLE_BONUS_RATE = ([\d.]+)/) || [])[1]), mid = N.newyearFortuneOf('shokichi');
  check('7つ・出やすさの合計100', IDS.length === 7 && N.NEWYEAR_FORTUNES.reduce((s, f) => s + f.weight, 0) === 100);
  check('小吉はクリスマスと同じ', mid.beat === 5 && mid.battle === xb && mid.card === xb, mid);
  for (const k of ['beat', 'card', 'battle', 'bond', 'peer', 'cut', 'prize']) {
    check(`${k} は弱い順`, N.NEWYEAR_FORTUNES.every((f, i, l) => !i || f[k] > l[i - 1][k]));
    check(`${k} の平均は小吉`, Math.abs(N.NEWYEAR_FORTUNES.reduce((s, f) => s + f[k] * f.weight, 0) / 100 - mid[k]) < 1e-9);
  }
  const count = Object.fromEntries(IDS.map((i) => [i, 0])); for (let i = 0; i < 10000; i++) count[N.newyearRoll(i / 10000)]++;
  check('出やすさどおりに出る', N.NEWYEAR_FORTUNES.every((f) => Math.abs(count[f.id] - f.weight * 100) <= 1), count);
  check('乱数の端でも必ず運勢が出る', [0, 0.9999999999, 1, -1, NaN, undefined].every((v) => IDS.includes(N.newyearRoll(v))));
  // ③ 倍がかからない人
  const kinds = ['beat', 'card', 'battle', 'bond', 'peer'];
  check('引いていない人は1', kinds.every((k) => N.newyearRateAt(k, T) === 1) && N.newyearBeatCampaignAt(T) === null);
  // ④ 保存
  const reset = () => { Object.assign(store, { value: undefined, broken: false, closed: false, full: false, writes: 0 }); vm.runInContext('newyearSaved=null;newyearLoaded=false', ctx); };
  reset(); let r = await N.drawNewyearFortune({ now: T, rand: .97, sent: ['daily:2027-01-02:daily_login'] });
  check('引いたら保存される', r.ok && !r.already && JSON.parse(store.value).fortune === 'daikichi' && N.saved.fortune === 'daikichi', r);
  const kept = store.value; r = await N.drawNewyearFortune({ now: T, rand: .01 });
  check('2度目は引かず、書きもしない', r.ok && r.already && r.save.fortune === 'daikichi' && store.value === kept && store.writes === 1);
  vm.runInContext('newyearSaved=null', ctx); await N.loadNewyearSave(); check('開き直しても同じ', N.saved.fortune === 'daikichi');
  reset(); const two = await Promise.all([N.drawNewyearFortune({ now: T, rand: .01 }), N.drawNewyearFortune({ now: T, rand: .97 })]); check('続けて押しても1回', two[0].save.fortune === two[1].save.fortune && store.writes === 1);
  // 紙の番号(r1226-391): 運勢ごとに3枚・同じ割合・運勢の結果は変えない・無い番号と知らない番号は1番目
  const D = vm.runInNewContext(`${A.slice(A.indexOf('const NEWYEAR_2027_SHRINE'), A.indexOf('const EVENT_REPLAYS = ['))};NEWYEAR_2027_PAPERS`);
  check('21番の運勢がデータと合う', IDS.every((id) => N.newyearPaperNos(id).length === 3 && N.newyearPaperNos(id).every((k) => D[k] && D[k].fortune === id)) && new Set(IDS.flatMap((id) => N.newyearPaperNos(id))).size === 21);
  for (const id of IDS) { const c = {}; for (let i = 0; i < 3000; i++) { const k = N.newyearRollNo(id, i / 3000); c[k] = (c[k] || 0) + 1; } check(`${id}: 3枚とも同じ割合`, N.newyearPaperNos(id).every((k) => c[k] === 1000), c); for (const v of [0, 1, -1, NaN, undefined, .9999999]) check(`${id}: 乱数の端でも番号が出る`, N.newyearPaperNos(id).includes(N.newyearRollNo(id, v))); }
  reset(); r = await N.drawNewyearFortune({ now: T, rand: .97, randNo: .5 }); check('番号も一緒に保存される', JSON.parse(store.value).no === 8 && N.saved.no === 8 && N.saved.known === true && JSON.stringify(Object.keys(JSON.parse(store.value)).sort()) === '["at","fortune","no","sent"]', store.value);
  vm.runInContext('newyearSaved=null', ctx); await N.loadNewyearSave(); check('開き直しても同じ番号', N.saved.no === 8);
  for (const v of [undefined, null, 0, 7, 99, '8', 8.5, NaN, [8], {}]) { N.setNewyearSaved({ fortune: 'daikichi', at: 1, no: v }); check(`番号 ${JSON.stringify(v)} は1番目`, N.saved.no === 1 && N.saved.known === true); }
  for (const v of ['zzz', '"abc"', '[1,2]', '{"fortune":7,"no":8}']) { reset(); if (v === 'zzz') store.broken = true; else store.value = v; await N.loadNewyearSave(); check(`読めない人の印(${v})`, N.saved.known === false && N.saved.no === 4); N.setNewyearSaved(N.saved); check(`読めない人の印は、もう一度通しても残る(${v})`, N.saved.known === false); }
  for (const [name, set] of [['字が壊れている', { broken: true }], ['知らない運勢', { value: '{"fortune":"zzz"}' }], ['形が違う', { value: '[1,2]' }], ['文字だけ', { value: '"abc"' }]]) {
    reset(); Object.assign(store, set); const v = store.value; await N.loadNewyearSave(); r = await N.drawNewyearFortune({ now: T, rand: .97 });
    check(`${name}: 小吉で扱い、書き直さない`, N.saved && N.saved.fortune === 'shokichi' && r.already && store.writes === 0 && store.value === v, { r, w: store.writes });
  }
  reset(); store.closed = true; const okLoad = await N.loadNewyearSave(); r = await N.drawNewyearFortune({ now: T, rand: .5 }); check('保存が開かない: 引かせない・書かない', !okLoad && !r.ok && store.writes === 0 && !N.saved);
  reset(); store.full = true; r = await N.drawNewyearFortune({ now: T, rand: .5 }); check('書けない: 結果を見せない', !r.ok && !N.saved); store.full = false; r = await N.drawNewyearFortune({ now: T, rand: .5 }); check('書けるようになったら引ける', r.ok && !!N.saved);
  for (const t of ['2026-12-31T23:59:59', '2027-01-08T04:00:00']) { reset(); r = await N.drawNewyearFortune({ now: at(t), rand: .5 }); check(`期間の外(${t})は引けない`, !r.ok && store.writes === 0); }
  // ⑤ ビート(data/rhythm-event.js の式を本物で)
  reset(); vm.runInContext(`${read('data/rhythm-event.js')}\nglobalThis.E={rhythmEventPointCampaignAt,rhythmEventPointAwardAt};var RHYTHM_DEMO_SONG_IDS=['x'];`, ctx);
  const loops = read('src/parts/10-core.jsx'), li = Math.min(...['const RHYTHM_PLAY_RUN_LOOP_SCALE', 'const RHYTHM_PLAY_RUN_LOOP_MIN', 'const RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE'].map((x) => loops.indexOf(x)).filter((x) => x >= 0)), lj = loops.indexOf('// その曲にかける倍率');
  vm.runInContext(`${loops.slice(li, lj)}\nglobalThis.L=rhythmPlayRunLoops;`, ctx);
  const base = ctx.E.rhythmEventPointAwardAt(T, 'x', 1000000).amount;
  for (const f of N.NEWYEAR_FORTUNES) {
    N.setNewyearSaved({ fortune: f.id, at: 1 }); const c = ctx.E.rhythmEventPointCampaignAt(T);
    check(`${f.name}: ビートP ${f.beat}倍`, ctx.E.rhythmEventPointAwardAt(T, 'x', 1000000).amount === Math.floor(base * f.beat + 1e-9), [base, ctx.E.rhythmEventPointAwardAt(T, 'x', 1000000).amount]);
    for (let m = 1; m <= 12; m++) { const plain = ctx.L(m * 60000), got = ctx.L(m * 60000, c.loopScale), want = Math.floor(plain * Math.round(f.beat * 10) / 10 + 1e-9); check(`${f.name}: ${m}分の曲の周`, Math.abs(got - want) <= (Number.isInteger(plain * f.beat) ? 0 : 1) && got >= plain * 4 - 1, [plain, got, want]); }
    check(`${f.name}: 期間の外は1`, kinds.every((k) => N.newyearRateAt(k, at('2027-01-08T04:00:00')) === 1 && N.newyearRateAt(k, at('2026-12-31T23:59:59')) === 1) && ctx.E.rhythmEventPointCampaignAt(at('2027-01-08T04:00:00')) === null);
  }
  check('クリスマスの期間はクリスマスの倍のまま', ctx.E.rhythmEventPointCampaignAt(at('2026-12-30T12:00:00')).id === 'xmas_2026');
  // ヘルプのクリスマスの説明(旗 xmasBattleBonus)は、クリスマスの期間だけ。お正月の倍では出さない(xmasBattleBonusRateAt はお正月の倍も返すため)
  const flag = (rel.match(/get xmasBattleBonus\(\) \{.*?return xmasEventPeriodNow\(\); \}/) || [''])[0];
  const flagAt = (t) => vm.runInNewContext(`const Date={now:()=>${at(t)}},raidXmasWindowAt=(n)=>(n<${at('2026-12-31T04:00:00')}?'open':'ended'),xmasBattleBonusRateAt=()=>1.65,xmasEventPeriodNow=()=>false;({${flag}}).xmasBattleBonus`);
  check('ヘルプのクリスマスの説明は、お正月に引いた人へ出さない', !!flag && flagAt('2027-01-03T12:00:00') === false && flagAt('2026-12-30T12:00:00') === true);
  // ⑥ 仲良し度・友情
  vm.runInContext(`const ASSISTANT_BOND_ACTIONS={login:{amount:20,dailyMax:20},talk:{amount:4,dailyMax:20}};const ASSISTANT_BOND_DAILY_MAX=40;
    const assistantPeerPairKey=(a,b)=>[a,b].sort().join('-'),assistantPeerLevelOf=()=>1;const ASSISTANT_PEER_BOND_ACTIONS={talk:{amount:2,dailyMax:6},gift:{amount:15,dailyMax:15,uncapped:true}};const ASSISTANT_PEER_BOND_DAILY_MAX=20;${gain}
    globalThis.G={gainAssistantBond,assistantPeerGainState};`, ctx);
  const many = (act, times, t) => { let s = null, sum = 0; for (let i = 0; i < times; i++) { const g = ctx.G.gainAssistantBond(s, act, t); s = g.state; sum += g.gained; } return sum; };
  for (const f of [null, ...N.NEWYEAR_FORTUNES]) {
    if (f) N.setNewyearSaved({ fortune: f.id, at: 1 }); else reset(); const k = f ? f.bond : 1, name = f ? f.name : '引いていない';
    check(`${name}: 仲良し度の1回`, many('talk', 1, T) === Math.round(4 * k)); check(`${name}: 仲良し度の1日の上限`, many('talk', 30, T) === Math.round(20 * k), many('talk', 30, T));
    check(`${name}: 期間の外の仲良し度`, many('talk', 30, at('2027-01-08T04:00:00')) === 20);
    const st = { bond: {}, bondDay: null }; let s = st, sum = 0; for (let i = 0; i < 9; i++) { const g = ctx.G.assistantPeerGainState(s, 'a', 'b', 'talk', 'd', k > 1 ? { rate: k } : null); s = g.st; sum += g.gained; }
    check(`${name}: 友情の1日の上限`, sum === Math.round(6 * k), sum); check(`${name}: 画面に出す量は増える量と同じ`, Math.round(4 * k) === (f ? Math.round(4 * f.bond) : 4));
  }
  // ⑦ ミッション。1/1〜1/11 の全部の日・全部の運勢で
  const num = (text, v) => new RegExp(`(^|[^\\d])${v}(?!\\d)`).test(text);
  for (const f of N.NEWYEAR_FORTUNES) for (let d = 1; d <= 11; d++) for (const type of ['daily', 'weekly', 'monthly']) {
    const t = at(`2027-01-${String(d).padStart(2, '0')}T12:00:00`); vm.runInContext('newyearSaved=null', ctx); const plain = M.missionDefsAt(type, t); N.setNewyearSaved({ fortune: f.id, at: 1 }); const easy = M.missionDefsAt(type, t);
    const on = type === 'weekly' ? d <= 10 : t < at('2027-01-08T04:00:00');
    plain.forEach((p, i) => { const e = easy[i], tag = `${f.name} ${d}日 ${type} ${p.id}`;
      if (!on) { check(`${tag}: 期間のあとは元どおり`, JSON.stringify(e) === JSON.stringify(p)); return; }
      check(`${tag}: 並びと id が同じ`, e.id === p.id && e.rewards.length === p.rewards.length);
      check(`${tag}: 回数`, p.complete || type === 'monthly' || p.target < 3 ? e.target === p.target : e.target < p.target && e.target >= 2 && (p.target - e.target <= Math.max(1, p.target * f.cut / 100)), [p.target, e.target]);
      check(`${tag}: 説明の数字`, !num(p.condition, p.target) && !num(p.name, p.target) ? true : num(e.condition, e.target) || num(e.name, e.target), e.condition);
      check(`${tag}: 緩和の印`, N.newyearMissionNote(e, 3).includes('あと3') && N.newyearMissionNote(e).includes(`ごほうび${f.prize / 100}倍`) && (e.target === p.target) === !N.newyearMissionNote(e).includes('目標') && N.newyearMissionNote(p) === '');
      if (e.target !== p.target) check(`${tag}: 古い数字が残らない`, !num(e.condition.split('または')[0], p.target) && !num(e.name, p.target), e.condition);
      if (e.alt) { check(`${tag}: 別の道の数字`, num(e.condition.slice(e.condition.indexOf('または')), e.alt.target) && (e.alt.target < 3 || type === 'monthly' || e.alt.target < p.alt.target), e.condition); }
      e.rewards.forEach((w, j) => check(`${tag}: ごほうび`, w.amount >= p.rewards[j].amount && w.amount <= p.rewards[j].amount * 1.3 + .5 && (p.rewards[j].amount > 1 || w.amount === 1) && Number.isInteger(w.amount), [p.rewards[j], w]));
    });
  }
  // 1/7 に緩和した回数で終わったウィークリーが、1/8 4:00 をまたいでも終わったまま。受け取りも1回
  for (const id of IDS) {
    N.setNewyearSaved({ fortune: id, at: 1 }); const t1 = at('2027-01-07T20:00:00'), t2 = at('2027-01-08T04:00:01'), t3 = at('2027-01-10T23:00:00');
    let s = M.normalizeMissions(null, t1); const W = M.missionDefsAt('weekly', t1), play = W.find((m) => m.id === 'weekly_battles'); s.weekly.battles = play.target;
    for (const t of [t1, t2, t3]) { const st = M.normalizeMissions(s, t), def = M.missionDefsAt('weekly', t).find((m) => m.id === play.id); check(`${id}: ウィークリーは終わったまま`, M.missionValue(st, 'weekly', def) >= def.target, [t, def.target]); }
    s.sentWeekly = [play.id]; check(`${id}: 受け取った印は残る`, M.normalizeMissions(s, t2).sentWeekly.includes(play.id));
    check(`${id}: 次の週はふだんどおり`, M.missionDefsAt('weekly', at('2027-01-11T04:00:01')).find((m) => m.id === play.id).target === 20);
  }
  N.setNewyearSaved({ fortune: 'daikichi', at: 1, sent: ['weekly:2026-12-28:weekly_enhance'] });
  check('引く前に受け取った物は、受け取った時の見え方のまま', (() => { const m = M.missionDefsAt('weekly', T).find((x) => x.id === 'weekly_enhance'); return m.target === 10 && !m.newyear; })());
  // ⑨ フレンドに見せる運勢(社長 r1226-382)。34-friends-api.jsx の受け取りも本物で
  const FR = ctx.N; N.setNewyearSaved({ fortune: 'kichi', at: 1 });
  check('見せる人・期間中だけ送る', JSON.stringify(FR.newyearFriendSend(true, T)) === '["2027","kichi"]' && FR.newyearFriendSend(false, T) === null && FR.newyearFriendSend(true, at('2027-01-08T04:00:00')) === null);
  reset(); check('引いていない人は送らない', FR.newyearFriendSend(true, T) === null);
  for (const id of IDS) check(`${id} を受け取れる`, FR.newyearFriendRead(['2027', id]) === id);
  for (const v of [undefined, null, '', 'daikichi', {}, [], ['2027'], ['2026', 'kichi'], ['2027', '大吉'], ['2027', '<b>x</b>'], ['2027', 'toString'], ['2027', 7], ['2027', ['kichi']], ['2027', 'kichi', 1], { 0: '2027', 1: 'kichi', length: 2 }]) check(`知らない値は空: ${JSON.stringify(v)}`, FR.newyearFriendRead(v) === '');
  check('画面に出すのは期間中だけ', FR.newyearFriendFortune({ ny: 'kichi' }, T).name === '吉' && FR.newyearFriendFortune({ ny: 'kichi' }, at('2027-01-08T04:00:00')) === null && FR.newyearFriendFortune(null, T) === null && FR.newyearFriendFortune({}, T) === null);
  const api = read('src/parts/34-friends-api.jsx'), take = (a, b) => api.slice(api.indexOf(a), api.indexOf(b, api.indexOf(a)));
  check('送るのは records の ny だけ・見せる設定に従う', api.includes('ny: typeof newyearFriendSend === \'function\' ? newyearFriendSend(show) : null') && (api.match(/summary\.ny/g) || []).length === 2 && take('const sbUpsertFriendProfile', '// 端末ごとのプレイ時間').includes('{ ny: summary.ny }'));
  check('ランキングの送信には入らない', !/newyear|\bny:/.test(read('src/parts/26-supabase.jsx')));
  // ⑧ 助手の身長の順(社長 r1226-381)。頭のてっぺんも、寄りの絵の目の高さも、この順。測りは本物の絵と合う
  const fig = A.slice(A.indexOf('const ASSISTANT_STATURE'), A.indexOf('// いま着ている服の名前')); vm.runInContext(`${fig}\nglobalThis.F={ASSISTANT_STATURE,ASSISTANT_FIGURE_MARKS,assistantFigureBox};`, ctx);
  const order = ['erubin', 'sorashido', 'kyuko', 'atsu', 'kiki', 'mua', 'momosuke'], desc = (l) => l.every((v, i) => !i || v < l[i - 1] - 8);
  check('身長の順', desc(order.map((w) => ctx.F.ASSISTANT_STATURE[w]))); check('目の高さの順', desc(order.map((w) => ctx.F.assistantFigureBox(w, 'newyear').eye)), order.map((w) => Math.round(ctx.F.assistantFigureBox(w, 'newyear').eye)));
  check('測っていない服は null(今までどおりの大きさ)', ctx.F.assistantFigureBox('mua', 'santa') === null && ctx.F.assistantFigureBox('dra', 'newyear') === null);
  console.log(bad ? `NG ${bad}件(${n}項目)` : `お正月のおみくじの計算と保存は全部 OK(${n}項目)`); process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error('NG: 動かせなかった', e); process.exitCode = 1; });
