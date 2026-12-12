#!/usr/bin/env node
// ビートクエストの物語の台本(docs/progress/beat-quest-story-2026-12-11/ch1-script.md)を、ゲームのデータの形に組み直して確かめる道具(2026-12-12 r1212-002)。
//   社長が台本を読んで直したあと、すぐデータへ入れられるように、台本の書き方の誤りを先に見つける。
//   ・場面ごとに組み直す(OUT-0 / 話ごとの 題の札・始まり・地図の1行・宝箱・宿屋・寄り道・仲間の話・ボスの前・終わり / OUT-章末)
//   ・話し手(who)が登録済みか、表情(e)が8つのどれかか、台詞か場面の文のどちらかがあるか、を見る
//   node tools/mode/beat-quest-story-build.js            … 確かめて、場面ごとの行数を出す
//   node tools/mode/beat-quest-story-build.js --json <出力> … 組み直した物を JSON で書き出す(データへ入れる段で使う)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const SRC = path.join(ROOT, 'docs/progress/beat-quest-story-2026-12-11/ch1-script.md');
const EXPR = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'];
// 今いる話し手(助手と、data/assistants.js の STORY_GUEST_SPEAKERS)。台本にしか出ない新しい話し手は NEW に並べ、データへ入れる段で足す
const asText = fs.readFileSync(path.join(ROOT, 'monster-hero/data/assistants.js'), 'utf8');
const known = new Set([...asText.matchAll(/^\s*\{?\s*id:\s*'([a-z_]+)',\s*name:/gm)].map((m) => m[1]));
const NEW = new Set(['takt', 'npc_king', 'npc_chief', 'npc_minion', 'npc_minion_boss']);
const field = (line, key) => { const m = line.match(new RegExp(`(?<![A-Za-z])${key}:'((?:[^'\\\\]|\\\\.)*)'`)); return m ? m[1] : null; };
const sceneKey = (h) => {
  if (/^題の札/.test(h)) return 'card';
  if (/^始まり|^王様の間|^タクトがしゃべりだす/.test(h)) return 'start';
  if (/^地図の1行/.test(h)) return 'map';
  if (/^宝箱/.test(h)) return 'chest';
  if (/^宿屋/.test(h)) return 'inn';
  if (/^寄り道/.test(h)) return 'side';
  if (/^仲間の話/.test(h)) return 'companion';
  if (/^ボスの前/.test(h)) return 'boss';
  if (/^終わり/.test(h)) return 'end';
  return null;
};
const md = fs.readFileSync(SRC, 'utf8').split('\n');
const out = { chapter: 1, title: 'はじまりの草原', out0: [], episodes: [], outEnd: [] };
const problems = [];
let cur = null, scene = null, inCode = false, where = '';
const push = (row) => {
  if (cur === 'out0') out.out0.push(row);
  else if (cur === 'outEnd') out.outEnd.push(row);
  else if (cur && scene) { (cur[scene] = cur[scene] || []).push(row); }
};
md.forEach((raw, i) => {
  if (raw.startsWith('```')) { inCode = !inCode; return; }
  if (inCode) {
    if (!cur || (!scene && typeof cur === 'object')) return;
    const m = raw.match(/^\s*(\d階):\s*(\{.*\})\s*,?\s*$/);
    const line = m ? m[2] : raw.trim();
    if (!line.startsWith('{')) return;
    const row = { at: i + 1 };
    if (m) row.floor = m[1];
    const who = field(line, 'who'); const e = field(line, 'e');
    const t = field(line, 't'); const fx = field(line, 'fxText');
    if (who) row.who = who; if (e) row.e = e; if (t) row.t = t; if (fx) row.fxText = fx;
    for (const k of ['bg', 'bgm', 'frame']) { const v = field(line, k); if (v) row[k] = v; }
    if (/band:true/.test(line)) row.band = true; if (/bandBig:true/.test(line)) row.bandBig = true;
    const hm = line.match(/holdMs:(\d+)/); if (hm) row.holdMs = Number(hm[1]);
    if (who && !known.has(who) && !NEW.has(who)) problems.push(`${where} ${i + 1}行目: 話し手 ${who} が登録されていない`);
    if (e && !EXPR.includes(e)) problems.push(`${where} ${i + 1}行目: 表情 ${e} は8つのどれでもない`);
    if (!row.band && !t) problems.push(`${where} ${i + 1}行目: 台詞(t)が無い`);
    if (row.band && !fx) problems.push(`${where} ${i + 1}行目: 帯の行に場面の文(fxText)が無い`);
    if (!row.band && !who) problems.push(`${where} ${i + 1}行目: 話し手(who)が無い`);
    push(row);
    return;
  }
  let m;
  if ((m = raw.match(/^## OUT-0/))) { cur = 'out0'; scene = null; where = 'OUT-0'; return; }
  if ((m = raw.match(/^## OUT-章末/))) { cur = 'outEnd'; scene = null; where = 'OUT-章末'; return; }
  if ((m = raw.match(/^## 第(\d+)話「([^」]+)」/))) { cur = { no: Number(m[1]), title: m[2] }; out.episodes.push(cur); scene = null; where = `第${m[1]}話`; return; }
  if (raw.startsWith('## ')) { cur = null; scene = null; return; }
  if ((m = raw.match(/^### (.*)$/)) && cur && typeof cur === 'object') { scene = sceneKey(m[1]); if (!scene) problems.push(`${where}: 場面「${m[1]}」の置き場所が決まっていない`); else if (scene === 'side') { cur.sideTitles = cur.sideTitles || []; cur.sideTitles.push(m[1]); } return; }
});
// 話の数・題の札・始まりと終わりがそろっているか
if (out.episodes.length !== 10) problems.push(`話の数が ${out.episodes.length}(10話のはず)`);
out.episodes.forEach((ep) => {
  if (ep.no > 1 && !(ep.card && ep.card.length)) problems.push(`第${ep.no}話: 題の札が無い`);
  if (!(ep.start && ep.start.length)) problems.push(`第${ep.no}話: 始まりが無い`);
  if (!(ep.end && ep.end.length)) problems.push(`第${ep.no}話: 終わりが無い`);
});
if (!out.out0.length) problems.push('OUT-0 が無い');
if (!out.outEnd.length) problems.push('OUT-章末 が無い');
const speakers = new Set();
const walk = (rows) => (rows || []).forEach((r) => r.who && speakers.add(r.who));
walk(out.out0); walk(out.outEnd); out.episodes.forEach((ep) => Object.values(ep).forEach((v) => Array.isArray(v) && walk(v)));
const newOnes = [...speakers].filter((w) => !known.has(w));
const count = (ep) => ['card', 'start', 'map', 'chest', 'inn', 'side', 'companion', 'boss', 'end'].map((k) => `${k}${(ep[k] || []).length}`).join(' ');
console.log(`OUT-0 ${out.out0.length}行 / OUT-章末 ${out.outEnd.length}行`);
out.episodes.forEach((ep) => console.log(`第${ep.no}話「${ep.title}」 ${count(ep)}`));
console.log(`話し手 ${speakers.size}人(まだ登録の無い話し手: ${newOnes.join('・') || 'なし'})`);
const ji = process.argv.indexOf('--json');
if (ji > 0 && process.argv[ji + 1]) { fs.writeFileSync(process.argv[ji + 1], JSON.stringify(out, null, 1)); console.log(`書き出し: ${process.argv[ji + 1]}`); }
if (problems.length) { problems.forEach((p) => console.log(`NG: ${p}`)); process.exit(1); }
console.log('OK: 台本はデータへ入れられる形です');
