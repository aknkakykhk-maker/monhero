#!/usr/bin/env node
// モンヒロビート「助手とのセッション」(助手をマルチの部屋に CPU として呼ぶ)の決めごとを、通信も画面も使わずに確かめる。
//
//   node tools/mode/rhythm-assistant-session-check.js
//
// 設計の正本: docs/progress/beat-assistant-session/PLAN.md(社長の決定 2026-11-07)。見るのは:
//   ・保存は新しいキー mh_rhythm_assistant_session_v1 だけ。壊れた保存でも既定値で読める・助手は性格を持たない
//   ・セッションLv はマスモンと同じ式(上限 Lv.100)。好きな曲 ×1.3・苦手な曲 ×1.5 の経験値。同じ回は2度数えない
//   ・好み度は -2〜+3。苦手な曲も一緒に遊ぶと少しずつ上がる
//   ・助手のスコアはマスモンの作り(rhythmBuddyPlay)を使い、満点を超えない
//   ・マスモンの控え(mh_rhythm_buddy_v1 の calls)に kind・assistantId を足しても、古い控えはマスモンとして読める(⑦)
//   ・公開の印(RELEASE_FLAGS.rhythmAssistantSession)が偽のあいだは、呼ぶシートに助手のタブを出さない
//   ・演奏の仕組み(判定・スコア・ランキング)には触れない: 助手の計算は 30-rhythm-play.jsx から呼ばれない
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const BUDDY = P('33-rhythm-buddy.jsx');
const SESSION = P('33-rhythm-assistant-session.jsx');
const LINES = P('33-rhythm-assistant-session-lines.jsx');
const SCREEN = P('80-screen-rhythm-assistant-session.jsx');
const SHEET = P('80-screen-rhythm-buddy.jsx');
const MULTI = P('77-screen-rhythm-multi.jsx');
const PLAY = P('30-rhythm-play.jsx');
const FLAGS = P('17-release-changelog-login-missions.jsx');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

const sb = { Math, Date, Object, Number, String, Array, JSON, console };
vm.createContext(sb);
vm.runInContext(`${BUDDY}\n${SESSION}\n;globalThis.__s={
  key:RHYTHM_ASSIST_SESSION_KEY, ids:RHYTHM_ASSIST_SESSION_IDS, norm:rhythmAssistSessionNormalize, mon:rhythmAssistSessionMon, level:rhythmAssistSessionLevel,
  like:rhythmAssistSessionLike, taste:rhythmAssistSessionTaste, mood:rhythmAssistSessionMood, expScale:rhythmAssistSessionExpScale,
  play:rhythmAssistSessionPlay, apply:rhythmAssistSessionApplyLive, choose:rhythmAssistSessionChooseSong, idOf:rhythmAssistSessionIdOf, keyOf:rhythmAssistSessionKey,
  TASTE:RHYTHM_ASSIST_SESSION_TASTE, enabled:rhythmAssistSessionEnabled,
  normCalls:rhythmBuddyNormalizeCalls, useFreeCall:rhythmBuddyUseFreeWithCall, settle:rhythmBuddySettleCall, buddyNorm:rhythmBuddyNormalize,
  levelInfo:rhythmBuddyLevelInfo, max:RHYTHM_BUDDY_LEVEL_MAX, buddyGain:rhythmBuddyExpGain, why:RHYTHM_BUDDY_PICK_WHY };`, sb);
const s = sb.__s;

// ---- 保存 ----
check('保存は新しいキー mh_rhythm_assistant_session_v1', s.key === 'mh_rhythm_assistant_session_v1');
check('助手は8人(みゅあ・きき・ももすけ・ドラ・あつ・きゅうこ・ソラシド・えるびん)', JSON.stringify(s.ids) === JSON.stringify(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']));
{
  const broken = [null, undefined, 'x', 3, [], { mons: 'x' }, { mons: { mua: { exp: 'zz', songs: [1], likes: [3], trait: 'brave' }, nobody: { exp: 99 } } }];
  const ok = broken.every((raw) => { try { const st = s.norm(raw); return st && typeof st.mons === 'object' && !st.mons.nobody && Object.values(st.mons).every((m) => m.exp >= 0 && m.trait === '' && typeof m.likes === 'object' && !Array.isArray(m.likes)); } catch (e) { return false; } });
  check('壊れた保存・知らない助手でも、既定値で読める(助手は性格を持たない)', ok);
  check('一度も呼んでいない助手は Lv.1', s.level(null, 'mua') === 1);
}
// ---- 好み ----
{
  check('好きな曲・苦手な曲は、どの助手も3曲と1曲', Object.values(s.TASTE).every((t) => t.like.length === 3 && t.dislike.length >= 1));
  check('みゅあはトリコが好き・Grievous Lady が苦手', s.taste('mua', 'toriko') === 'like' && s.taste('mua', 'grievous_lady') === 'dislike' && s.taste('mua', 'evans') === '');
  check('曲の別の版(短い版)も同じ曲として扱う', s.taste('kiki', 'kiki_issen_short') === 'like' && s.taste('erubin', 'crazy_party_night_full') === 'dislike');
  const empty = s.mon(null, 'mua');
  check('好み度は 好き=+3・苦手=-2・ふつう=0 から', s.like(empty, 'mua', 'toriko') === 3 && s.like(empty, 'mua', 'grievous_lady') === -2 && s.like(empty, 'mua', 'evans') === 0);
  const played = { ...empty, likes: { grievous_lady: 9, evans: 100 } };
  check('苦手な曲も一緒に遊ぶと少しずつ上がり、上限は +3', s.like(played, 'mua', 'grievous_lady') === 1 && s.like(played, 'mua', 'evans') === 3);
  check('好きな曲は ご機嫌(少し上がる・ブレ小)・苦手は 不機嫌(少し下がる・ブレ大)・ふつうは 普通', s.mood(3).id === 'good' && s.mood(-2).id === 'bad' && s.mood(0).id === 'normal' && s.mood(2).id === 'normal');
  check('経験値は 好き ×1.3・苦手 ×1.5・ふつう ×1', s.expScale(3) === 1.3 && s.expScale(-1) === 1.5 && s.expScale(0) === 1);
}
// ---- 育ち ----
{
  const base = { round: 'r1', songId: 'toriko', diffId: 'MASTER', durationMs: 120000, teamRank: 'S', dayKey: '2026-11-07', nowMs: Date.UTC(2026, 10, 7, 3), score: 900000, maxScore: 1000000, chartLevel: 26, humans: 1 };
  const r1 = s.apply(null, 'mua', base);
  const plain = s.buddyGain('MASTER', 'S', '', '');
  check('1ライブで経験値が入る(好きな曲は ×1.3)', !!r1.next && r1.gain === Math.round(plain * 1.3), `${r1.gain} / マスモンと同じ式の素の値 ${plain}`);
  const r2 = s.apply(r1.next, 'mua', base);
  check('同じ回(round)は2度数えない', r2.next === null && r2.gain === 0);
  const dis = s.apply(null, 'mua', { ...base, songId: 'grievous_lady', round: 'r2' });
  check('苦手な曲は経験値 ×1.5', dis.gain === Math.round(plain * 1.5), String(dis.gain));
  const nobody = s.apply(null, 'nobody', base);
  check('知らない助手は育てない', nobody.next === null);
  let st = null;
  for (let i = 0; i < 400; i += 1) { const r = s.apply(st, 'kiki', { ...base, songId: 'evans', round: `x${i}` }); st = r.next || st; }
  check('セッションLv の上限は Lv.100', s.level(st, 'kiki') === 100 && s.max === 100, `Lv.${s.level(st, 'kiki')}`);
  check('育てても、ほかの助手の育ちは変わらない', s.level(st, 'mua') === 1);
  check('助手は性格を持たない(育っても空のまま)', s.mon(st, 'kiki').trait === '');
  let st2 = null; let ups = 0;
  for (let i = 0; i < 9; i += 1) { const r = s.apply(st2, 'mua', { ...base, songId: 'grievous_lady', round: `g${i}` }); st2 = r.next; ups += r.likeUp; }
  check('苦手な曲を9回一緒に遊ぶと、好み度が -2 → +1(好きになった)', s.like(s.mon(st2, 'mua'), 'mua', 'grievous_lady') === 1 && ups === 3);
}
// ---- スコア ----
{
  const args = { state: null, assistantId: 'sorashido', songId: 'monster_hero', diffId: 'MASTER', totalNotes: 800, maxScore: 1000000, durationMs: 120000, chartLevel: 26, humans: 1, nowMs: Date.UTC(2026, 10, 7, 3) };
  const scores = []; for (let i = 0; i < 200; i += 1) scores.push(s.play({ ...args, rand: Math.random }).score);
  check('助手のスコアは満点を超えず、0 より大きい', scores.every((x) => x > 0 && x <= 1000000), `${Math.min(...scores)}〜${Math.max(...scores)}`);
  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const fixed = () => 0.5;
  const like = s.play({ ...args, rand: fixed }).score;
  const dis = s.play({ ...args, songId: 'kaze_ga_soyogu', rand: fixed }).score;
  const mid = s.play({ ...args, songId: 'evans', rand: fixed }).score;
  check('同じ条件なら、好きな曲 > ふつう > 苦手な曲', like > mid && mid > dis, `${like} / ${mid} / ${dis}`);
  check('目安: Lv.1・MASTER Lv.26・初めての曲はマスモンと同じくらい(55〜70万)', avg(scores) > 500000 && avg(scores) < 760000, String(Math.round(avg(scores))));
}
// ---- 選曲の候補 ----
{
  const cat = ['toriko', 'evans', 'grievous_lady', 'monster'];
  const r = s.choose(null, 'mua', cat, () => 0);
  check('好きな曲を候補に出しやすい(理由は「大好き」)', r.songId === 'toriko' && r.why === 'love' && typeof s.why.love === 'string');
  const n = s.choose(null, 'mua', [], () => 0);
  check('遊べる曲が無ければ選ばない', n.songId === '');
  const avoid = Array.from({ length: 50 }, (_, i) => s.choose(null, 'mua', ['grievous_lady', 'evans'], () => (i % 10) / 10 + 0.05).songId);
  check('苦手な曲は、ほかに曲があれば候補に出さない', avoid.every((id) => id === 'evans'));
}
// ---- 部屋の中の印 ----
check('部屋の中の印は as:<助手id>(マスモンの id と混ざらない)', s.keyOf('mua') === 'as:mua' && s.idOf('as:mua') === 'mua' && s.idOf('as:nobody') === '' && s.idOf('m123') === '' && s.idOf(null) === '');
// ---- 控え(マスモンと同じ財布) ----
{
  const old = s.normCalls([{ id: 'a', masuId: 'm1', paid: 'free', day: '2026-11-07', at: 1, load: 'L', started: false }]);
  check('古い控え(kind が無い)はマスモンとして読む(⑦)', old.length === 1 && old[0].kind === 'masu' && old[0].assistantId === '');
  const st = s.useFreeCall(null, '2026-11-07', { id: 'c1', masuId: 'as:mua', at: 1, load: 'L', kind: 'assistant', assistantId: 'mua' });
  check('助手を呼ぶと、マスモンと同じ無料回数を1つ使い、控えに kind・assistantId を残す', st && st.used === 1 && st.calls[0].kind === 'assistant' && st.calls[0].assistantId === 'mua');
  const back = s.settle(st, 'c1', 'end', '2026-11-07');
  check('1曲も始まらずに部屋を出たら、無料1回を返す(マスモンと同じ1本)', back && back.refund === 'free' && back.next.used === 0 && back.next.calls.length === 0);
}
// ---- 公開の印・つなぎ ----
check('公開の印 rhythmAssistantSession は真(2026-11-07 社長「この文で公開」)', /\n  rhythmAssistantSession: true,/.test(FLAGS));
check('一度きりの案内は新しいキー mh_rhythm_assistant_session_seen_v1・8人ぶんの台詞はプレイヤーを {name} で呼ぶ', /const RHYTHM_ASSIST_SESSION_SEEN_KEY = 'mh_rhythm_assistant_session_seen_v1';/.test(SCREEN) && (SCREEN.match(/^  [a-z]+: '[^']*\{name\}[^']*',$/gm) || []).length >= 8);
check('印は RELEASE_FLAGS.rhythmAssistantSession === true のときだけ真', /RELEASE_FLAGS\.rhythmAssistantSession === true/.test(SESSION));
check('呼ぶシートの助手のタブは、印が偽のあいだは出さない', /const assistOn = rhythmAssistSessionEnabled\(\) && /.test(SHEET) && /const tabNow = assistOn \? tab : 'masu';/.test(SHEET));
check('部屋で助手を呼ぶのも、印が偽のあいだはしない', /if \(!who \|\| !rhythmAssistSessionEnabled\(\) \|\| !RHYTHM_MULTI\.canSummon\(\)\)/.test(MULTI));
check('部屋の知らせに助手の印(as)を載せ、受け取る側は小文字だけ通す', /as: c\.as \|\| undefined/.test(MULTI) && /out\.as = rhythmMultiText\(raw\.as, 20\)\.replace\(\/\[\^a-z\]\/g, ''\)/.test(MULTI));
check('部屋の頭(cpuBrain)は助手の振り分けで包む', /rhythmAssistSessionWrapBrain\(rhythmBuddyMakeBrain\(songs\), songs\)/.test(MULTI));
check('結果画面で、呼んだ助手を育てる(RhythmAssistSessionGrowth)', /<RhythmAssistSessionGrowth key=\{assistantId\} assistantId=\{assistantId\}/.test(MULTI));
check('演奏の仕組みには触れない(30-rhythm-play.jsx は助手のセッションを呼ばない)', !/rhythmAssistSession|RHYTHM_ASSIST_SESSION/.test(PLAY));
check('助手のスコアをランキングへ送らない(助手の計算の部品は送信の関数を呼ばない)', !/sbUpsert|sbInsert|submitRhythm|rankings/.test(SESSION + SCREEN));
{
  // 台詞は txt が正本。部品は道具で作った生成物(食い違いを見張る)
  const { spawnSync } = require('child_process');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools/mode/rhythm-assistant-session-lines-import.js'), '--check'], { encoding: 'utf8' });
  check('台詞の部品は txt(docs/progress/beat-assistant-session/lines)と同じ', r.status === 0, (r.stdout || '').trim().split('\n').slice(-2).join(' '));
}
// ---- 段階2: 演奏中の顔とひとこと・Lv で開くもの ----
{
  const APP = P('60-app.jsx');
  // 演奏画面には「読むだけの窓」を置くだけ。窓へ書くのは hud・曲・時刻だけで、演奏画面の中では窓を読まない
  // jd・frames は、マルチの観戦(2026-11-11)のために足した「見られているあいだだけ判定の番号をためる配列」と「フレームの数」。
  //   演奏画面は書き足すだけで、判定・スコアには使わない(読むのは送る側 77 の watchSend だけ)。数から外す
  const writes = PLAY.match(/RHYTHM_PLAY_WATCH\.(?!jd\b|jx\b|frames\b)[a-zA-Z]+(?:===|=)/g) || [];
  const reads = (PLAY.match(/RHYTHM_PLAY_WATCH\.(?!jd\b|jx\b|frames\b)[a-zA-Z]+/g) || []).length;
  check('演奏画面は窓(RHYTHM_PLAY_WATCH)に書くだけで、判定・スコアに使わない', writes.length >= 4 && writes.every((w) => /\.(hud|songId|timeMs)=/.test(w) || /===/.test(w)) && reads === writes.length, `${reads}か所`);
  check('顔とひとことは演奏画面の外(60-app)から、マルチで印が立っているときだけ重ねる', /gameState==='RHYTHM_PLAY'&&rhythmPlay&&rhythmPlay\.from==='multi'&&rhythmAssistSessionEnabled\(\)&&<RhythmAssistSessionPlayFace /.test(APP));
  check('ビートP の上乗せは、セッションLv とデュオの両方(rhythmAssistSessionRewardBonusNow)', /assistBonus=rhythmPlay\.from==='multi'&&rhythmAssistSessionEnabled\(\)\?rhythmAssistSessionRewardBonusNow\(\):0/.test(APP));
  check('ひとことは1.6秒で消える', /const RHYTHM_ASSIST_SESSION_BUBBLE_MS = 1600;/.test(SCREEN));
  check('同じ曲で同じ場面のひとことは1回だけ(said に覚える)', /if \(said\.has\(key\)\) continue;/.test(SCREEN));
  check('サビで顔が光るのは セッションLv.15 から', /const RHYTHM_ASSIST_SESSION_GLOW_LEVEL = 15;/.test(SESSION) && /glow && rhythmAssistSessionLevel\(state, aid\) >= RHYTHM_ASSIST_SESSION_GLOW_LEVEL/.test(SCREEN));
  check('ビートP の上乗せは 周回の報酬の倍率(multiScale)にだけ掛ける', /const multiScale=rhythmPlay\.from==='multi'\?Math\.round\(rhythmMultiTotalScale\([^)]*\)\*\(1\+assistBonus\)\*100\)\/100:1;/.test(APP));
  check('セッションLv の祝い(growthFxSessionLevel)は、印が立っていて関数があるときだけ・まとめて1回で呼ぶ', /if \(!rhythmAssistSessionEnabled\(\) \|\| typeof growthFxSessionLevel !== 'function'\) return;/.test(SCREEN) && /if \(q\.timer\) return;/.test(SCREEN));
  check('結果のカードは「CPU」ではなく「助手」の印', /data-rhythm-multi-assist-mark[^>]*>助手<\/b>/.test(MULTI));
}
{
  const sb2 = { Math, Date, Object, Number, String, Array, JSON, console, RHYTHM_SONG_CLIMAX: { x: [[1000, 2000, 0.6], [5000, 9000, 1]] } };
  vm.createContext(sb2);
  vm.runInContext(`${BUDDY}\n${SESSION}\n;globalThis.__t={apply:rhythmAssistSessionApplyLive,bonus:rhythmAssistSessionRewardBonus,climax:rhythmAssistSessionInClimax,level:rhythmAssistSessionLevel,norm:rhythmAssistSessionNormalize};`, sb2);
  const t = sb2.__t;
  check('サビは強さ0.9以上の区間だけ', t.climax('x', 6000) && !t.climax('x', 1500) && !t.climax('x', 9500) && !t.climax('nope', 6000));
  let st = null; let tickets = 0; const got = [];
  for (let i = 0; i < 400; i += 1) { const r = t.apply(st, 'atsu', { round: `t${i}`, songId: 'evans', diffId: 'MASTER', durationMs: 120000, teamRank: 'S', dayKey: '2026-11-07', nowMs: 1, score: 1, maxScore: 1000000 }); if (r.next) st = r.next; if (r.tickets) { tickets += r.tickets; got.push(`Lv.${t.level(st, 'atsu')}:${r.tickets}`); } }
  check('セッション券は Lv.35 で1枚・Lv.65 で2枚・Lv.100 で3枚(合わせて6枚・1回ずつ)', tickets === 6 && got.length === 3, got.join(' '));
  check('渡した節目は保存に残る(読み直しても二重に渡さない)', JSON.stringify(t.norm(JSON.parse(JSON.stringify(st))).mons.atsu.rewarded) === JSON.stringify([35, 65, 100]));
  const lv = (exp) => ({ mons: { mua: { exp } } });
  check('ビートP の上乗せ: Lv.19 は0・Lv.20 で +2%・2人なら足す', t.bonus(lv(0), ['mua']) === 0 && t.bonus(st, ['atsu']) === 0.08 && t.bonus(st, ['atsu', 'atsu']) === 0.08 && t.bonus(st, ['atsu', 'nobody']) === 0.08);
}

// ---- 段階3: 台詞・デュオ・合体・仲良し度 ----
{
  const sb3 = { Math, Date, Object, Number, String, Array, JSON, console };
  vm.createContext(sb3);
  vm.runInContext(`${BUDDY}\n${SESSION}\n${LINES}\n;globalThis.__d={duos:rhythmAssistSessionDuos,bonus:rhythmAssistSessionDuoBonus,SOLO:RHYTHM_ASSIST_SESSION_SOLO_LINES,PAIR:RHYTHM_ASSIST_SESSION_PAIR_LINES,ids:RHYTHM_ASSIST_SESSION_IDS};`, sb3);
  const d = sb3.__d;
  const lv = { 'kiki-mua': 5, 'atsu-mua': 3, 'atsu-kiki': 2, 'dra-kyuko': 4 };
  const levelOf = (a, b) => lv[[a, b].sort().join('-')] || 1;
  const seen = (a, b) => [a, b].sort().join('-') === 'kiki-mua';
  const one = d.duos(['mua', 'atsu'], levelOf, seen);
  check('友情Lv3 からデュオ(Lv2 以下はならない)', one.length === 1 && one[0].key === 'atsu-mua' && !one[0].result && !one[0].gattai && d.duos(['kiki', 'atsu'], levelOf, seen).length === 0);
  const three = d.duos(['atsu', 'mua', 'kiki'], levelOf, seen);
  check('友情Lv の高いペアから組み、1人は1つのデュオだけ', three.length === 1 && three[0].key === 'kiki-mua' && three[0].result && three[0].gattai);
  const four = d.duos(['mua', 'kiki', 'dra', 'kyuko'], levelOf, () => false);
  check('4人なら2組。Lv5 でも特別なお話を見ていなければ合体しない', four.length === 2 && four.every((x) => !x.gattai) && four.find((x) => x.key === 'dra-kyuko').result);
  check('デュオ(Lv4 以上)1組につきビートP +5%', Math.abs(d.bonus(four) - 0.1) < 1e-9 && d.bonus(one) === 0);
  const scenes = ['join', 'first', 'like', 'dislike', 'combo', 'miss', 'climax', 'last', 'mvp', 'high', 'mid', 'low', 'fc', 'levelup', 'likeup', 'overcome'];
  check('1人ぶんの台詞は、8人とも全部の場面がある', d.ids.every((id) => d.SOLO[id] && scenes.every((sc) => Array.isArray(d.SOLO[id][sc]) && d.SOLO[id][sc].length > 0)));
  let pairOk = 0; for (let i = 0; i < d.ids.length; i += 1) for (let j = i + 1; j < d.ids.length; j += 1) { const t = d.PAIR[[d.ids[i], d.ids[j]].sort().join('-')]; if (t && ['play', 'result', 'gattai'].every((sc) => t[sc] && t[sc].length)) pairOk += 1; }
  check('デュオの台詞は28ペアとも 演奏中・結果・合体 がある', pairOk === 28, `${pairOk}ペア`);
  check('デュオの掛け合いは1曲3回まで・合体は1曲1回', /const RHYTHM_ASSIST_SESSION_DUO_TALK_MAX = 3;/.test(SESSION) && /duoTalks < RHYTHM_ASSIST_SESSION_DUO_TALK_MAX/.test(SCREEN) && /const g = !gattaiDone \? duos\.find\(\(d\) => d\.gattai\) : null;/.test(SCREEN));
  check('友情Lv は assistantPeerGain(a, b, \'session\') で足し、同じ回(round)に2度は足さない', /assistantPeerGain\(ids\[i\], ids\[j\], 'session'\)/.test(SCREEN) && /if \(RHYTHM_ASSIST_SESSION_PEER_DONE\.has\(pk\)/.test(SCREEN));
  check('友情Lv は読むだけ(助手のセッションの部品は ASSISTANT_PEER_STORE を書き換えない)', !/ASSISTANT_PEER_STORE\.set|storeSet\(ASSISTANT_PEER/.test(SCREEN + SESSION));
  check('デュオは公開の印 assistantPeer が偽なら組まない', /if \(typeof assistantPeerEnabled !== 'function' \|\| !assistantPeerEnabled\(\)/.test(SCREEN));
  const DATA = fs.readFileSync(path.join(ROOT, 'monster-hero/data/assistants.js'), 'utf8');
  check('友情Lv の行動 session は +3・1日12(ペアの1日の上限の中・uncapped なし)', /\n  session: \{ amount:3, dailyMax:12, label:'2人でセッションをした' \},/.test(DATA));
}
// ---- 見た目・オプション ----
{
  const sb4 = { Math, Date, Object, Number, String, Array, JSON, console };
  vm.createContext(sb4);
  vm.runInContext(`${BUDDY}\n${SESSION}\n;globalThis.__o={norm:rhythmAssistSessionNormalize};`, sb4);
  const o = sb4.__o;
  check('オプション「助手のひとこと」は 全部/少なめ/切る。無い人・壊れた値は「全部」', o.norm(null).talk === 'all' && o.norm({ talk: 'few' }).talk === 'few' && o.norm({ talk: 'off' }).talk === 'off' && o.norm({ talk: 'zzz' }).talk === 'all');
  check('「切る」なら部屋のチャットも演奏中のふきだしも出さない(合体の光は出す)', /if \(mode === 'off'\) return '';/.test(SCREEN) && /if \(queue\.length \|\| hideAt \|\| mode === 'off'\) return;/.test(SCREEN) && /const rows = mode === 'off' \? null : rhythmAssistSessionPickPair\(g, 'gattai', usedPair\);/.test(SCREEN));
  check('結果のカード: Lv.45 で枠が助手の色・Lv.90 で名前入りの背景(MVP のカードは今のまま)', /const RHYTHM_ASSIST_SESSION_FRAME_LEVEL = 45;/.test(SESSION) && /const RHYTHM_ASSIST_SESSION_BACK_LEVEL = 90;/.test(SESSION) && /if \(!who \|\| isMvp\) return undefined;/.test(SCREEN) && /style=\{rhythmAssistSessionCardStyle\(r\.m, isMvp\)\}/.test(MULTI));
}
// ---- 得意の応援(Lv.25) ----
{
  const sb5 = { Math, Date, Object, Number, String, Array, JSON, console };
  vm.createContext(sb5);
  vm.runInContext(`${BUDDY}\n${SESSION}\n;globalThis.__c={cheer:rhythmAssistSessionCheer,apply:rhythmAssistSessionApplyLive};`, sb5);
  const c = sb5.__c;
  const base = { level: 25, fc: false, marvRate: 0.5, ratio: 0.8, cleared: true, firstSong: false, diffId: 'NORMAL' };
  check('得意の応援は Lv.25 から(Lv.24 では出ない)', c.cheer('dra', { ...base, level: 24 }) === null && !!c.cheer('dra', base));
  check('みゅあ: フルコンでビートP+3 / ももすけ: 9割以上でビートP+3 / あつ: 95%以上でビートP+3 / えるびん: 7割未満でビートP+3',
    c.cheer('mua', { ...base, fc: true }).points === 3 && c.cheer('mua', base) === null && c.cheer('momosuke', { ...base, ratio: 0.9 }).points === 3
    && c.cheer('atsu', { ...base, ratio: 0.95 }).points === 3 && c.cheer('atsu', { ...base, ratio: 0.94 }) === null && c.cheer('erubin', { ...base, ratio: 0.6 }).points === 3);
  check('きき: MARVELOUS 9割で経験値+10% / ドラ: クリアで+10% / きゅうこ: はじめての曲で+20% / ソラシド: HARD 以上で+10%',
    c.cheer('kiki', { ...base, marvRate: 0.9 }).exp === 0.1 && c.cheer('dra', base).exp === 0.1 && c.cheer('kyuko', { ...base, firstSong: true }).exp === 0.2
    && c.cheer('sorashido', { ...base, diffId: 'HARD' }).exp === 0.1 && c.cheer('sorashido', base) === null);
  check('途中でやめた・クリアしていない曲では応援しない', c.cheer('dra', { ...base, cleared: false }) === null);
  const args = { round: 'r', songId: 'evans', diffId: 'MASTER', durationMs: 1, teamRank: 'S', dayKey: 'd', nowMs: 1, score: 1, maxScore: 1000000 };
  const plain = c.apply(null, 'dra', args).gain; const up = c.apply(null, 'dra', { ...args, expBonus: 0.1 }).gain; const capped = c.apply(null, 'dra', { ...args, expBonus: 5 }).gain;
  check('経験値の上乗せは足すだけ(上限 +20%)', up === Math.round(plain * 1.1) && capped === Math.round(plain * 1.2), `${plain}→${up}・${capped}`);
  check('ビートP は育ちが数えた回だけ(同じ回は2度足さない)', /if \(outcome && outcome\.cheer && outcome\.cheer\.points > 0 && typeof addRhythmEventPoints === 'function'\)/.test(SCREEN));
}
// ---- 曲の聞きどころ(Lv.75・社長「全部の曲」) ----
{
  const sb6 = { Math, Date, Object, Number, String, Array, JSON, console };
  vm.createContext(sb6);
  vm.runInContext(`${BUDDY}\n${SESSION}\n${LINES}\n;globalThis.__l={SOLO:RHYTHM_ASSIST_SESSION_SOLO_LINES,ids:RHYTHM_ASSIST_SESSION_IDS,base:rhythmAssistSessionListenBase};`, sb6);
  const l = sb6.__l;
  const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/mode/rhythm-released-chart-lock.json'), 'utf8'));
  const released = [...new Set(Object.keys(lock.charts).map((k) => k.split(/[:|@/]/)[0]))];
  const songsLike = released.map((id) => ({ songId: id }));
  const families = [...new Set(released.map((id) => l.base(id, songsLike)))];
  const pending = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/progress/beat-assistant-session/lines/listen-pending.json'), 'utf8')).songs || [];
  const covered = (id) => l.ids.every((a) => l.SOLO[a] && Array.isArray(l.SOLO[a][`listen:${id}`]) && l.SOLO[a][`listen:${id}`].length > 0);
  const missing = families.filter((id) => !covered(id) && !pending.includes(id));
  check('公開中の曲は、8人ぶんの聞きどころがある(まだの曲は listen-pending.json に載っている。新曲は8人ぶん書いてから入れる)', missing.length === 0, missing.join(' '));
  const stale = pending.filter((id) => covered(id) || !families.includes(id));
  check('listen-pending.json に、もう書き終えた曲・公開していない曲が残っていない', stale.length === 0, stale.join(' '));
  check('別の版(短い版・フル版)は元の曲の聞きどころを使う', l.base('rose_short', [{ songId: 'rose' }, { songId: 'rose_short' }]) === 'rose' && l.base('toward_the_stars_short', [{ songId: 'toward_the_stars_short' }]) === 'toward_the_stars_short');
  check('聞きどころはセッションLv.75 から・曲が決まったとき', /const RHYTHM_ASSIST_SESSION_LISTEN_LEVEL = 75;/.test(SESSION) && /kind === 'song' && rhythmAssistSessionLevel\(RHYTHM_ASSIST_SESSION_STORE\.get\(\), assistantId\) >= RHYTHM_ASSIST_SESSION_LISTEN_LEVEL/.test(SCREEN));
}
// ---- プロフィールの札・称号・特別な台詞の束 ----
{
  const sb7 = { Math, Date, Object, Number, String, Array, JSON, console };
  vm.createContext(sb7);
  vm.runInContext(`${BUDDY}\n${SESSION}\n${LINES}\n;globalThis.__p={badges:rhythmAssistSessionBadges,apply:rhythmAssistSessionApplyLive,SOLO:RHYTHM_ASSIST_SESSION_SOLO_LINES,ids:RHYTHM_ASSIST_SESSION_IDS};`, sb7);
  const p2 = sb7.__p;
  let st = null; for (let i = 0; i < 400; i += 1) { const r = p2.apply(st, 'kiki', { round: `b${i}`, songId: 'evans', diffId: 'MASTER', durationMs: 1, teamRank: 'S', dayKey: 'd', nowMs: 1, score: 1, maxScore: 1000000 }); st = r.next || st; }
  const b = p2.badges(st);
  check('プロフィールの札は Lv.50 から・Lv.100 で称号「セッションマスター」', b.length === 1 && b[0].assistantId === 'kiki' && b[0].master === true && p2.badges(null).length === 0);
  const PROFILE = P('56-screen-profile.jsx');
  check('プロフィールの欄は印が偽ならなにも出さない(RhythmAssistSessionProfileBadges)', /typeof RhythmAssistSessionProfileBadges==='function'&&<RhythmAssistSessionProfileBadges\/>/.test(PROFILE) && /function RhythmAssistSessionProfileBadges\(\) \{\n  const state = useRhythmAssistSessionState\(\);\n  if \(!rhythmAssistSessionEnabled\(\)\) return null;/.test(SCREEN));
  check('特別な台詞の束(Lv.50・80・100)が8人ぶんある', p2.ids.every((id) => ['sp50', 'sp80', 'sp100'].every((sc) => p2.SOLO[id] && p2.SOLO[id][sc] && p2.SOLO[id][sc].length)));
}
// ---- プレイヤーの呼び方(docs/rules/CALL_NAMES.md・2026-11-07 社長) ----
{
  const bare = (LINES.match(/'[^']*ブリーダー(?!Lv|P|経験値)[^']*'/g) || []);
  check('台詞でプレイヤーを「ブリーダー」と直に呼ばない({name} と書く)', bare.length === 0, bare.slice(0, 3).join(' / '));
  check('{name} は話す助手の呼び方に置きかえる(rhythmAssistSessionSpeak → assistantSpeakText)', /return \[hit\[0\], rhythmAssistSessionSpeak\(assistantId, hit\[1\]\)\];/.test(SCREEN) && /rhythmAssistSessionSpeak\(who, String\(text\)/.test(SCREEN) && /assistantSpeakText\(text, c\.name, lv, style, assistantId\)/.test(SCREEN));
  check('本体が名前・仲良し度・呼び方を渡す', /rhythmAssistSessionSetCall\(\{ name: breederName, levelOf:/.test(P('60-app.jsx')));
}
// ---- 呼ぶシートの複数選択(2026-11-07 社長「1人ずつじゃなくて複数選択がほしい」) ----
{
  check('マスモンと助手をタブをまたいで選び、まとめて呼ぶ(picks・callAll)', /const \[picks, setPicks\] = React\.useState\((\[\]|\(\) => \(preselectAssistant[^\n]*: \[\]\))\);/.test(SHEET) && /const callAll = async \(\) => \{/.test(SHEET) && /picked=\{pickedAssistantIds\} onToggle=\{\(id\) => togglePick\('assistant', id\)\}/.test(SHEET));
  check('部屋の空き席より多くは選べない(空き席は部屋が渡す)', /if \(picks\.length >= freeSeats\) \{ setPickNote/.test(SHEET) && /freeSeats=\{view \? Math\.max\(0, RHYTHM_MULTI_ROOM_MAX - \(view\.members \|\| \[\]\)\.length\) : 0\}/.test(MULTI));
  check('使う回数は1人1回のまま(無料から先・足りないぶんは券)。券が足りないときは押せない', /const useFree = Math\.min\(freeLeft, paidPicks\);/.test(SHEET) && /const shortTickets = Math\.max\(0, useTickets - tickets\);/.test(SHEET) && /disabled=\{busy \|\| !picks\.length \|\| shortTickets > 0\}/.test(SHEET));
  check('デュオになる組み合わせを選んでいるあいだに出す', /data-rhythm-buddy-multi-duo/.test(SHEET));
}
check('部屋の入口のボタンは「呼ぶ」+マスモンと助手の小さな顔(社長 2026-11-07)', /data-rhythm-buddy-header-faces/.test(MULTI) && /<span className="mt-0\.5 text-\[10px\] font-black">呼ぶ<\/span>/.test(MULTI));
check('演奏の結果が出たら、演奏中の顔とひとことは消す(結果のボーナスの枠に重ねない)', /const done = !!document\.querySelector\('\[data-rhythm-result\]'\);/.test(SCREEN) && /if \(!ids\.length \|\| ended\) return null;/.test(SCREEN));
// 助手ライフとのつなぎ(2026-11-07 ナカヨシ5と決めた窓口)
check('寝ているかは助手ライフの正本 assistantLifeAsleep で読む', /typeof assistantLifeAsleep !== 'function'\) return false;\s*try \{ return assistantLifeAsleep\(id\) === true;/.test(SCREEN));
check('起こして部屋に入れたときだけ assistantLifeOnWoken へ知らせる(断られた・入れなかったときは呼ばない)', /if \(!joined\) endBuddy\(key, call\.id\);\s*else if \(wokeUp\) rhythmAssistSessionNoteWoken\(who\.id\);/.test(MULTI) && /assistantLifeOnWoken\(\{ assistantId: id, came: true, at: Date\.now\(\) \}\)/.test(SCREEN));
// 画面に出す名前は正式名称「モンヒロビート」(略称「モンビー」はキャラクターの会話だけ・CLAUDE.md ⑤)。呼ぶシートの札と内訳の文を見張る(ミハリ 2026-11-07)
check('呼ぶシートの札と内訳の文に、略称「モンビー」を使わない', !/data-rhythm-assist-visit[^\n]*モンビー/.test(SCREEN) && !/visitPicks \? `\([^`]*モンビー/.test(SHEET));
check('呼び直したら、前に断られた一言を消す(来てくれたのに古い一言が残っていた・ミハリ B5)', /onCallStart=\{\(\) => setBuddyRefused\(null\)\}/.test(MULTI) && /if \(typeof onCallStart === 'function'\)/.test(SHEET));
// 寝ている助手(社長 2026-11-07「呼んで来てくれるときもあれば断られるときある」)。来てくれる割合は統括の案
{
  const ctx = { Math };
  vm.createContext(ctx);
  const m = SCREEN.match(/const rhythmAssistSessionWakeChance = [\s\S]*?\n\};/);
  if (m) vm.runInContext(m[0].replace('const rhythmAssistSessionWakeChance', 'this.f'), ctx);
  const f = ctx.f;
  check('寝ている助手の来てくれる割合: もと5割・夜型+2割・仲良し度で最大+2割・呼び直すたび+2割・9割まで', !!f
    && f({}) === 0.5 && f({ nightOwl: true }) === 0.7 && f({ bondLevel: 10, bondMax: 10 }) === 0.7 && f({ bondLevel: 1, bondMax: 10 }) === 0.5
    && f({ retries: 1 }) === 0.7 && f({ nightOwl: true, bondLevel: 10, bondMax: 10, retries: 3 }) === 0.9);
}
check('寝ている助手に断られたら、払う前に戻る(回数も券も使わない)・シートに一言を出す', /if \(!paid && rhythmAssistSessionAsleep\(who\.id\)\) \{\s*const woke = rhythmAssistSessionTryWake\(who\.id\);\s*wokeUp = woke\.came;\s*if \(!woke\.came\) \{ setBuddyRefused\(/.test(MULTI) && /data-rhythm-assist-refused=/.test(SHEET));
check('来てくれたら、部屋に来たときの一言を起こされた一言(woke)にする', /RHYTHM_ASSIST_SESSION_WAKE\.woke\.delete\(assistantId\)\) \{ const w = say\('woke'\)/.test(SCREEN));
check('呼ぶシートに「💤 寝ている」の札', /data-rhythm-assist-asleep[^>]*>💤 寝ている</.test(SCREEN));
check('モンビーに出かけている助手は回数なし(社長 2026-11-07)。呼ぶ時点で assistantLifeAtBeat を見て、払わず・控えも残さない', /const rhythmAssistSessionVisitFree = \(id\) =>/.test(SCREEN) && /assistantLifeAtBeat\(id\) === true/.test(SCREEN) && /let paid = rhythmAssistSessionVisitFree\(who\.id\) \? 'visit' : '';/.test(MULTI) && /if \(!paid\) paid = await rhythmBuddyPay\(call, day, onUseBuddyTicket\);/.test(MULTI));
check('呼ぶシート: モンヒロビートにいる助手の札「🎵 いまモンヒロビートにいる・回数なし」・その人数は回数と券の数に入れない', /data-rhythm-assist-visit aria-label=\"🎵 いまモンヒロビートにいる・回数なし\"/.test(SCREEN) && /const paidPicks = picks\.length - visitPicks;/.test(SHEET));
check('誘うときも、モンビーにいる助手なら回数が無くても誘える', /if \(!rhythmAssistSessionVisitFree\(id\) && !rhythmAssistSessionCanPayNow\(\)\)/.test(SCREEN));
check('助手ライフの受け口へ知らせる(typeof で確かめてから assistantLifeOnSessionLive)', /if \(typeof assistantLifeOnSessionLive === 'function'\)/.test(SCREEN) && /assistantLifeOnSessionLive\(\{ assistantId, partnerIds, songId, levelUp, level, duo, at \}\)/.test(SCREEN));
check('家の部屋の「モンヒロビートに誘う」は、券を使うときの確かめを通して rhythmAssistSessionInvite を呼ぶ(ASSISTANT_LIFE_LINKS.beatInvite)', /ASSISTANT_LIFE_LINKS\.beatInvite = \(id, before\) => rhythmAssistSessionInviteAsk\(id, before\);/.test(SCREEN) && /return rhythmAssistSessionInvite\(id, \{ ticketOk: ticket \}\);/.test(SCREEN));
let askDone = Promise.resolve();
// 2026-12-27: 気づかないうちに券を使わせない。押す前に何を使うかを出し、券を使うときだけ1回確かめる
{
  const cutS = (from, to) => { const a = SCREEN.indexOf(from), b = SCREEN.indexOf(to, a); return SCREEN.slice(a, b); };
  const sb = { Number, Promise, free: 0, tickets: 0, visit: false, asked: [], answer: true, opened: [], closed: 0 };
  vm.createContext(sb);
  vm.runInContext(`const RHYTHM_ASSIST_SESSION_INVITE = { app: { tickets: () => tickets, confirm: async (o) => { asked.push(o); return answer; } } };
    const RHYTHM_BUDDY_STORE = { get: () => null }; const rhythmBuddyFreeLeft = () => free; const rhythmBuddyDayKey = () => 'd'; const rhythmAssistSessionVisitFree = (id) => visit && !!id;
    const rhythmAssistSessionName = () => 'きき'; const rhythmAssistSessionInvite = (id, o) => { opened.push([id, o.ticketOk]); return { ok: true }; };
    ${cutS('const rhythmAssistSessionCost = ', 'const rhythmAssistSessionInviteDone')}
    globalThis.cost = rhythmAssistSessionCost; globalThis.ask = (id) => rhythmAssistSessionInviteAsk(id, () => { closed += 1; });`, sb);
  const at = (o) => { Object.assign(sb, { free: 0, tickets: 0, visit: false, answer: true, asked: [], opened: [], closed: 0 }, o); return sb.cost('kiki'); };
  check('押す前の字: 無料の残り・券1枚と今の枚数・どちらも無い・モンヒロビートにいる', at({ free: 2, tickets: 5 }).text === '今日の無料 あと2回' && at({ tickets: 3 }).text === 'セッション券を1枚使います(いま3枚)'
    && at({}).kind === 'none' && at({ visit: true, tickets: 3 }).kind === 'visit');
  const HOUSE = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero/src/parts/56-assistant-life-house.jsx'), 'utf8');
  check('家の2つの行とも、その字を出し、どちらも無いときは押せない・閉じるのは誘うと決まってから', /sub=\{beatCost\.text\} disabled=\{beatCost\.kind === 'none'\}/.test(HOUSE) && /sub: beatCost\.text, disabled: beatCost\.kind === 'none'/.test(HOUSE) && /void ASSISTANT_LIFE_LINKS\.beatInvite\(id, \(\) => \{ [^\n]*close\(\); \}\);/.test(HOUSE));
  // 家の beat をそのまま動かす。誘うと決まるまでは、家を閉じず、今日の目標「遊ぶ」の印も付けない
  {
    const line = (HOUSE.match(/^  const beat = \(id\) => .*$/m) || [''])[0];
    const h = { marks: [], closed: 0, asked: [] };
    vm.createContext(h);
    vm.runInContext(`const ASSISTANT_LIFE_LINKS = { beatInvite: (id, before) => { asked.push([id, before]); } }; const assistantLifeGoalNote = (k) => { marks.push(k); }; const close = () => { closed += 1; };
${line}
globalThis.beat = beat;`, h);
    h.beat('kiki');
    const before = h.asked.length === 1 && h.marks.length === 0 && h.closed === 0;
    h.asked[0][1]();
    check('今日の目標「遊ぶ」の印は、誘うと決まってから1回だけ付く(確かめをやめた時は付かない)', before && h.marks.join() === 'play' && h.closed === 1);
  }
  check('誘ってから部屋に入るまでに券が要るようになったら、黙って使わず呼ぶ窓を開く', /if \(!p\.ticketOk && rhythmAssistSessionCost\(p\.id\)\.kind === 'ticket'\) \{ setCallPreselect\(p\.id\); setBuddySheet\('pick'\);/.test(MULTI));
  check('券で呼んだら「セッション券を◯枚使いました(残り◯枚)」を出す(マスモン・助手の両方)', (MULTI.match(/paid === 'ticket'\) RHYTHM_BUDDY_USED_NOTE\.add\(\);/g) || []).length === 2 && (MULTI.match(/\{buddySheetLayer\}\{buddyUsedLayer\}/g) || []).length === 2);
  askDone = (async () => {
    at({ free: 1, tickets: 3 }); await sb.ask('kiki'); const f = sb.asked.length === 0 && sb.closed === 1 && sb.opened.length === 1 && sb.opened[0][1] === false;
    at({ tickets: 3 }); await sb.ask('kiki'); const t = sb.asked.length === 1 && /1枚使います\(いま3枚\)/.test(sb.asked[0].message) && sb.closed === 1 && sb.opened[0][1] === true;
    at({ tickets: 3, answer: false }); await sb.ask('kiki'); const n = sb.asked.length === 1 && sb.closed === 0 && sb.opened.length === 0;
    check('無料なら確かめずにすぐ・券なら1回確かめる・やめたら家も閉じず誘わない', f && t && n, `${f} ${t} ${n}`);
  })();
}
check('助手ライフへ「1曲一緒に遊んだ」を知らせる窓口 rhythmAssistSessionOnLive がある(育ちを保存したあとに1回)', /const rhythmAssistSessionOnLive = \(fn\)/.test(SCREEN) && /rhythmAssistSessionEmitLive\(\{\s*assistantId, partnerIds:/.test(SCREEN) && /gain: outcome\.gain \|\| 0, levelUp: outcome\.levelUp \|\| 0, level, likeUp: outcome\.likeUp \|\| 0,\s*duo:/.test(SCREEN));
check('「モンビーへ誘う」は払えないとき部屋へ行かずに知らせる(no_ticket)', /if \(!rhythmAssistSessionVisitFree\(id\) && !rhythmAssistSessionCanPayNow\(\)\) return rhythmAssistSessionInviteDone\(onResult, \{ ok: false, reason: 'no_ticket' \}\);/.test(SCREEN));
check('誘いは5分で消える・1回だけ使う(部屋に入る前にやめたら何もしない)', /RHYTHM_ASSIST_SESSION_INVITE_TTL_MS = 5 \* 60 \* 1000/.test(SCREEN) && /const rhythmAssistSessionTakeInvite = /.test(SCREEN));
check('誘いで開いたら自分だけの部屋を作り、入れてから呼ぶ(払うのは呼ぶシートと同じ callAssistant)', /rhythmAssistSessionPeekInvite\(\) \|\| RHYTHM_MULTI\.view\(\)\) return;\s*createPrivate\(\);/.test(MULTI) && /void callAssistant\(who\)\.then\(\(r\) => done\(/.test(MULTI));
check('友情Lv の上がり方に段の名前を添える「+3(Lv4 いい友だち)」', /const rhythmAssistSessionPeerGainText = /.test(SCREEN) && /ASSISTANT_PEER_BOND_LEVELS\.find\(\(x\) => x\.level === level\)/.test(SCREEN) && /gains\[rhythmAssistSessionPairKey\(ids\[i\], ids\[j\]\)\] = \{ gained: r\.gained, level: r\.levelAfter \}/.test(SCREEN));
// 助手のひとことを本当に動かす(2026-11-28 r1126-111 社長「モンビーで助手入れても喋らなくなった」)。
// 結果への反応(reactResult)の中で後から const special を宣言していて、上の special() が「初期化の前に使った」エラーになり、
// 例外を握りつぶして毎回黙っていた。部品を正規表現で探すだけでは見つからないので、場面ごと・Lv ごとに実際に呼んで、
// 例外を出さず台詞を返すことを見る
{
  const m = SCREEN.match(/const RHYTHM_ASSIST_SESSION_CALL = [\s\S]*?\n\};\n(?=\n\/\/ 部屋の中の「頭」)/);
  const ctx = { Math, String, Number, Object, Array, Set, Map, console };
  vm.createContext(ctx);
  let api = null; let loadErr = '';
  try {
    vm.runInContext(`${BUDDY}\n${SESSION}\n${LINES}\nconst RHYTHM_ASSIST_SESSION_WAKE = { woke: new Set() };\nlet __st = { mons: {}, talk: 'all' };\nconst RHYTHM_ASSIST_SESSION_STORE = { get: () => __st };\nconst RHYTHM_PLAY_DIFFICULTIES = [{ id: 'NORMAL', maxScore: 1000000 }];\n${m ? m[0] : ''}\n;globalThis.__k={talk:rhythmAssistSessionTalk,ids:RHYTHM_ASSIST_SESSION_IDS,setSt:(x)=>{__st=x;},lv:rhythmBuddyLevelInfo};`, ctx);
    api = ctx.__k;
  } catch (e) { loadErr = e.message; }
  check('助手のひとことの関数(rhythmAssistSessionTalk)を切り出して動かせる', !!(m && api), loadErr);
  if (api) {
    let exp100 = 1; while (api.lv(exp100).level < 100 && exp100 < 1e9) exp100 *= 2;
    const errs = []; const silent = [];
    for (const exp of [0, exp100]) {
      const mons = {}; api.ids.forEach((id) => { mons[id] = { exp }; });
      api.setSt({ mons, talk: 'all' });
      for (const id of api.ids) {
        const cases = [['join', {}], ['combo', {}], ['climax', {}], ['reactResult', { score: 950000, diffId: 'NORMAL' }], ['reactResult', { score: 800000, diffId: 'NORMAL' }],
          ['reactResult', { score: 500000, diffId: 'NORMAL' }], ['reactResult', { score: 1000000, diffId: 'NORMAL', fc: 1 }], ['result', { mvp: true }]];
        for (const [kind, extra] of cases) {
          let said = '';
          for (let i = 0; i < 6 && !said; i++) {
            try { said = api.talk({ assistantId: id, kind, songId: 'monster_hero', ...extra }); } catch (e) { errs.push(`${id} ${kind} Lv${api.lv(exp).level}: ${e.message}`); break; }
          }
          if (!said) silent.push(`${id} ${kind} Lv${api.lv(exp).level}`);
        }
      }
    }
    check('助手のひとこと: どの助手・どの場面(来た・コンボ・サビ・結果への反応・MVP)も例外を出さない(Lv1・Lv100)', !errs.length, errs.slice(0, 3).join(' / '));
    check('助手のひとこと: どの助手・どの場面も、何か話す(黙らない)', !silent.length, silent.slice(0, 5).join(' / '));
  }
}
askDone.catch((e) => { console.error(e); failed += 1; }).then(() => {
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
});
