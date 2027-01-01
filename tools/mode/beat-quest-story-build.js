#!/usr/bin/env node
// ビートクエストの物語の台本(docs/progress/beat-quest-story-2026-12-11/ch1-script.md)を、ゲームのデータの形に組み直して確かめる道具(2026-12-12 r1212-002)。
//   社長が台本を読んで直したあと、すぐデータへ入れられるように、台本の書き方の誤りを先に見つける。
//   ・場面ごとに組み直す(OUT-0 / 話ごとの 題の札・始まり・地図の1行・宝箱・宿屋・寄り道・仲間の話・ボスの前・終わり / OUT-章末)
//   ・話し手(who)が登録済みか、表情(e)が8つのどれかか、台詞か場面の文のどちらかがあるか、を見る
//   node tools/mode/beat-quest-story-build.js            … 確かめて、場面ごとの行数を出す
//   node tools/mode/beat-quest-story-build.js --json <出力> … 組み直した物を JSON で書き出す(データへ入れる段で使う)
//   --ch 2 … 第2章(ch2-script.md・2026-12-27 港町の第2稿・戦いの間とボスの前)。外側は OUT-章の追加+OUT-章の始まり を第1章の OUT-0 の置き場所(out0)に入れる
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const CH = (() => { const i = process.argv.indexOf('--ch'); return i > 0 ? Number(process.argv[i + 1]) || 1 : 1; })();
const CHAPTERS = {
  1: { file: 'ch1-script.md', title: 'はじまりの草原', note: '2026-12-12 r1212-002 社長「読んだ。このまま入れてよい」' },
  2: { file: 'ch2-script.md', title: '港町ミナトーン', note: '2026-12-13 社長「台本のまま作り始める」' },
  3: { file: 'ch3-script.md', title: '宝箱の島', note: '2027-01-01 第2稿・説明の紙が先で、押すと台詞。体験版には含めない' },
};
if (!CHAPTERS[CH]) { console.log(`NG: 第${CH}章の台本は無い`); process.exit(1); }
const SRC = path.join(ROOT, 'docs/progress/beat-quest-story-2026-12-11', CHAPTERS[CH].file);
const EXPR = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'];
// 今いる話し手(助手と、data/assistants.js の STORY_GUEST_SPEAKERS)。台本にしか出ない新しい話し手は NEW に並べ、データへ入れる段で足す
const asText = fs.readFileSync(path.join(ROOT, 'monster-hero/data/assistants.js'), 'utf8');
const known = new Set([...asText.matchAll(/^\s*\{?\s*id:\s*'([a-z0-9_]+)',\s*name:/gm)].map((m) => m[1]));
// 第0章の人物(beatQuestPrologueActor('young_mua', …) → bq0_young_mua)。父の回想で第1・2章にも出る
for (const m of asText.matchAll(/beatQuestPrologueActor\('([a-z0-9_]+)'/g)) known.add(`bq0_${m[1]}`);
const NEW = new Set([]);
const field = (line, key) => { const m = line.match(new RegExp(`(?<![A-Za-z])${key}:'((?:[^'\\\\]|\\\\.)*)'`)); return m ? m[1] : null; };
const sceneKey = (h) => {
  if (/^題の札/.test(h)) return 'card';
  if (/^始まり|^王様の間|^タクトがしゃべりだす/.test(h)) return 'start';
  if (/^地図の1行/.test(h)) return 'map';
  if (/^宝箱/.test(h)) return 'chest';
  if (/^宿屋/.test(h)) return 'inn';
  if (/^寄り道/.test(h)) return 'side';
  if (/^仲間の話/.test(h)) return 'companion';
  if (/^1戦目の後/.test(h)) return 'mid';
  if (/^ボスの前/.test(h)) return 'boss';
  if (/^終わり/.test(h)) return 'end';
  return null;
};
const SCENES = ['card', 'start', 'map', 'chest', 'inn', 'side', 'companion', 'mid', 'boss', 'end'];
const md = fs.readFileSync(SRC, 'utf8').split('\n');
const out = { chapter: CH, title: CHAPTERS[CH].title, out0: [], episodes: [], outEnd: [] };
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
    for (const k of ['bandArt', 'bg', 'bgm', 'frame', 'cut', 'portFx', 'portArt', 'islandFx', 'islandArt', 'islandBox', 'tint', 'second']) { const v = field(line, k); if (v) row[k] = v; } // bandArt … 題字の帯に出す絵(本体の定数の名前・BEAT_QUEST_LOGO_ART)
    if (/band:true/.test(line)) row.band = true; if (/bandBig:true/.test(line)) row.bandBig = true;
    const hm = line.match(/holdMs:(\d+)/); if (hm) row.holdMs = Number(hm[1]);
    const at = line.match(/shakeAt:(\d+)/); if (at) row.shakeAt = Number(at[1]); if (/islandBig:true/.test(line)) row.islandBig = true;
    // 父の回想(社長 12/18 選択「第1・2章の2つを先に」): memory … 回想の色・figOut … 立ち絵を出さない・bq0Se … 第0章の音の合図(新しい音は足さない)
    if (/memory:true/.test(line)) row.memory = true; if (/figOut:true/.test(line)) row.figOut = true;
    if (/shake:true/.test(line)) row.shake = true;
    for (const [, key, values] of line.matchAll(/\b(bq0Se|stand):\[([^\]]*)\]/g)) {
      row[key] = values.split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    }
    // 立ち絵の顔: mood … 地の文と、聞いている間の顔 / pose … 話す人の立ち絵だけを、顔の札と違う絵に(39-beat-quest-story-stand.jsx の beatQuestStandSaid)
    for (const [, key, values] of line.matchAll(/\b(mood|pose):\{([^}]*)\}/g)) {
      row[key] = Object.fromEntries([...values.matchAll(/(\w+):'(\w+)'/g)].map(([, id, face]) => [id, face]));
      for (const [id, face] of Object.entries(row[key])) if (!known.has(id) || !EXPR.includes(face)) problems.push(`${where} ${i + 1}行目: ${key} の ${id}:${face} が登録されていない`);
    }
    if (row.stand && (row.stand.length > 2 || row.stand.some((id) => !known.has(id) && !/^foe2$|^foe:\w+$|^chere_(peek|bell)$/.test(id)))) problems.push(`${where} ${i + 1}行目: 立ち絵は登録済みの話し手を2人まで`);
    if (row.portArt && (row.stand?.length !== 1 || !/^port_[a-z]+$/.test(row.portArt))) problems.push(`${where} ${i + 1}行目: 港の山場の絵は話し手1人と組にする`);
    if (row.islandArt && ((row.stand && row.stand.length > 1) || !(Number(row.islandArt) >= 21 && Number(row.islandArt) <= 30))) problems.push(`${where} ${i + 1}行目: 島の相手の絵は話し手1人と組にする`);
    if (row.tint && !['dusk', 'night', 'lamp'].includes(row.tint)) problems.push(`${where} ${i + 1}行目: 知らない時間の色 ${row.tint}`);
    if (row.islandBox && !['lesson', 'pack', 'return', 'cape'].includes(row.islandBox)) problems.push(`${where} ${i + 1}行目: 知らない箱の遊び ${row.islandBox}`);
    if (who && !known.has(who) && !NEW.has(who)) problems.push(`${where} ${i + 1}行目: 話し手 ${who} が登録されていない`);
    if (e && !EXPR.includes(e)) problems.push(`${where} ${i + 1}行目: 表情 ${e} は8つのどれでもない`);
    if (!row.band && !t) problems.push(`${where} ${i + 1}行目: 台詞(t)が無い`);
    if (row.band && !fx) problems.push(`${where} ${i + 1}行目: 帯の行に場面の文(fxText)が無い`);
    if (!row.band && !who) problems.push(`${where} ${i + 1}行目: 話し手(who)が無い`);
    push(row);
    return;
  }
  let m;
  if ((m = raw.match(/^## OUT-0|^## OUT-章の追加|^## OUT-章の始まり/))) { cur = 'out0'; scene = null; where = 'OUT-0'; return; }
  if ((m = raw.match(/^## OUT-章末/))) { cur = 'outEnd'; scene = null; where = 'OUT-章末'; return; }
  if ((m = raw.match(/^## 第(\d+)話「([^」]+)」/))) { cur = { no: Number(m[1]), title: m[2] }; out.episodes.push(cur); scene = null; where = `第${m[1]}話`; return; }
  if (raw.startsWith('## ')) { cur = null; scene = null; return; }
  if ((m = raw.match(/^### (.*)$/)) && cur && typeof cur === 'object') { scene = sceneKey(m[1]); if (!scene) problems.push(`${where}: 場面「${m[1]}」の置き場所が決まっていない`); else if (scene === 'side') { cur.sideTitles = cur.sideTitles || []; cur.sideTitles.push(m[1]); } return; }
});
// 題の札の行に背景が無いと、回想から話だけを流したときに後ろの画面が透ける。その話の最初の背景(無ければ前の話の最後の背景)を付ける
{
  let lastBg = null;
  const bgIn = (rows) => { let b = null; (rows || []).forEach((r) => { if (r.bg) b = r.bg; }); return b; };
  out.episodes.forEach((ep) => {
    const first = (ep.start || []).find((r) => r.bg);
    const bg = first ? first.bg : lastBg;
    if (bg) (ep.card || []).forEach((r) => { if (!r.bg) r.bg = bg; });
    SCENES.filter((k) => k !== 'map').forEach((k) => { const b = bgIn(ep[k]); if (b) lastBg = b; });
  });
  // 第1話の札(OUT-0 の最後)も、第1話の始まりの背景にする
  const ep1 = out.episodes.find((e) => e.no === 1), f1 = ep1 && (ep1.start || []).find((r) => r.bg);
  const card1 = out.out0.filter((r) => r.bandBig && r.frame === 'game').pop();
  if (card1 && f1 && !card1.bg) card1.bg = f1.bg;
}
// 話の数・題の札・始まりと終わりがそろっているか
if (out.episodes.length !== 10) problems.push(`話の数が ${out.episodes.length}(10話のはず)`);
out.episodes.forEach((ep) => {
  if (ep.no > 1 && !(ep.card && ep.card.length)) problems.push(`第${ep.no}話: 題の札が無い`);
  if (!(ep.start && ep.start.length)) problems.push(`第${ep.no}話: 始まりが無い`);
  if (CH === 2 || CH === 3) for (const k of ['mid', 'boss']) {
    if (!ep[k]?.[0]?.bg || !ep[k][0].bgm) problems.push(`第${ep.no}話: ${k} の先頭に背景と曲が必要`);
  }
  if (!(ep.end && ep.end.length)) problems.push(`第${ep.no}話: 終わりが無い`);
});
if (!out.out0.length) problems.push('OUT-0 が無い');
if (!out.outEnd.length) problems.push('OUT-章末 が無い');
const speakers = new Set();
const walk = (rows) => (rows || []).forEach((r) => r.who && speakers.add(r.who));
walk(out.out0); walk(out.outEnd); out.episodes.forEach((ep) => Object.values(ep).forEach((v) => Array.isArray(v) && walk(v)));
const newOnes = [...speakers].filter((w) => !known.has(w));
const count = (ep) => SCENES.map((k) => `${k}${(ep[k] || []).length}`).join(' ');
console.log(`OUT-0 ${out.out0.length}行 / OUT-章末 ${out.outEnd.length}行`);
out.episodes.forEach((ep) => console.log(`第${ep.no}話「${ep.title}」 ${count(ep)}`));
console.log(`話し手 ${speakers.size}人(まだ登録の無い話し手: ${newOnes.join('・') || 'なし'})`);
// --write-data … data/assistants.js の印 // <beat-quest-story-ch1> 〜 // </beat-quest-story-ch1> の間を、台本から作り直す(手で写さない)
const jsStr = (v) => JSON.stringify(String(v).replace(/\\n/g, '\n').replace(/\\'/g, "'"));
const rowJs = (r) => {
  const parts = [];
  if (r.band) parts.push('band:true'); if (r.bandBig) parts.push('bandBig:true');
  for (const k of ['bandArt', 'bg', 'bgm', 'frame', 'cut', 'portFx', 'portArt', 'islandFx', 'islandArt', 'islandBox', 'tint', 'second', 'who', 'e']) if (r[k]) parts.push(`${k}:${jsStr(r[k])}`);
  if (r.frame === 'game') parts.push('frameLabel:"ビートクエスト"'); // わくの見出し(60-app.jsx のお話の画面・書かなければ「モンヒロ事件簿」)
  if (r.floor) parts.push(`floor:${jsStr(r.floor)}`);
  if (r.fxText) parts.push(`fxText:${jsStr(r.fxText)}`);
  if (r.memory) parts.push('memory:true'); if (r.figOut) parts.push('figOut:true');
  if (r.shake) parts.push('shake:true');
  for (const k of ['stand', 'bq0Se']) if (r[k]) parts.push(`${k}:${JSON.stringify(r[k])}`);
  for (const k of ['mood', 'pose']) if (r[k]) parts.push(`${k}:${JSON.stringify(r[k])}`);
  if (r.shakeAt) parts.push(`shakeAt:${r.shakeAt}`); if (r.islandBig) parts.push('islandBig:true');
  if (r.holdMs) parts.push(`holdMs:${r.holdMs}`);
  if (r.t) parts.push(`t:${jsStr(r.t)}`);
  return `{ ${parts.join(', ')} }`;
};
const rowsJs = (rows, ind) => `[\n${(rows || []).map((r) => `${ind}  ${rowJs(r)},`).join('\n')}\n${ind}]`;
if (process.argv.includes('--write-data') && !problems.length) {
  const block = [
    `// <beat-quest-story-ch${CH}>`,
    `// ビートクエスト第${CH}章「${out.title}」の台本(${CHAPTERS[CH].note})。`,
    `// 正本は docs/progress/beat-quest-story-2026-12-11/${CHAPTERS[CH].file}。ここは node tools/mode/beat-quest-story-build.js${CH > 1 ? ` --ch ${CH}` : ''} --write-data が作る(手で直さない)。`,
    CH === 2 || CH === 3 ? '//   out0 … 追加のディスク・題字 / episodes … card 題の札・start 始まり・map 地図の1行・mid 1戦目の後・boss ボスの前・end 終わり / outEnd … 画面の前へ' :
      '//   out0 … 届いたソフト(外側)・題字・第1話の札 / episodes … 10話(card 題の札・start 始まり・map 地図の1行(floor)・chest 宝箱・inn 宿屋・side 寄り道・companion 仲間の話・boss ボスの前・end 終わり) / outEnd … 章末(外側)',
    `const BEAT_QUEST_STORY_CH${CH} = Object.freeze({`,
    `  chapter: ${CH}, title: ${jsStr(out.title)},`,
    `  out0: ${rowsJs(out.out0, '  ')},`,
    '  episodes: [',
    ...out.episodes.map((ep) => [
      `    { no: ${ep.no}, title: ${jsStr(ep.title)},`,
      ...SCENES.filter((k) => ep[k] && ep[k].length).map((k) => `      ${k}: ${rowsJs(ep[k], '      ')},`),
      '    },',
    ].join('\n')),
    '  ],',
    `  outEnd: ${rowsJs(out.outEnd, '  ')},`,
    '});',
    `// </beat-quest-story-ch${CH}>`,
  ].join('\n');
  const file = path.join(ROOT, 'monster-hero/data/assistants.js');
  const src = fs.readFileSync(file, 'utf8');
  const re = new RegExp(`// <beat-quest-story-ch${CH}>[\\s\\S]*?// </beat-quest-story-ch${CH}>`);
  if (!re.test(src)) { console.log(`NG: data/assistants.js に印 // <beat-quest-story-ch${CH}> 〜 // </beat-quest-story-ch${CH}> が無い`); process.exit(1); }
  // 本体の側で手直しした章(第1章)は、注意書きを読んで止める。古い台本で上書きしない
  if (/--write-data で書き戻さない/.test(src.match(re)[0])) { console.log(`NG: 第${CH}章は data/assistants.js の側で書き直してある。--write-data では書き戻さない`); process.exit(1); }
  fs.writeFileSync(file, src.replace(re, () => block));
  console.log(`書き込み: data/assistants.js の BEAT_QUEST_STORY_CH${CH}`);
}
const ji = process.argv.indexOf('--json');
if (ji > 0 && process.argv[ji + 1]) { fs.writeFileSync(process.argv[ji + 1], JSON.stringify(out, null, 1)); console.log(`書き出し: ${process.argv[ji + 1]}`); }
if (problems.length) { problems.forEach((p) => console.log(`NG: ${p}`)); process.exit(1); }
console.log('OK: 台本はデータへ入れられる形です');
