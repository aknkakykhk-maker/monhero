// 事件簿の鐘・柱時計が何回打つかの一覧を作り、見張る(r1130 社長「柱時計が1回なるとかなのになり続けてる」)。
//   node tools/novel/xmas-novel-bell-count-check.js           見張る
//   node tools/novel/xmas-novel-bell-count-check.js --write   一覧 docs/progress/event-xmas-2026/BELL-COUNTS.md を作り直す
// 見るもの(ソースを読むだけ。ブラウザは使わない):
//   ① 本文に回数がある行(「1回鳴る」「12回」「9つ鳴る」「1度だけ」)は、その回数だけ打つ(画面の xmasNovelBellCountOf と同じ決め方で数える)
//   ② 柱時計の鐘(素材庫の clockChime)は、1打が長く鳴り続けない(減り方の時定数 0.75 秒まで・1打 4 秒)し、止める口(looper)を返す。合成の鐘(bellToll)も止める口を返す
//   ③ 場面が変わったら、鳴っている素材庫の音を静かに抜く(画面が xmasNovelLibStopAll(0.8) を呼ぶ)
//   ④ 一覧が新しい
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const DOC = 'docs/progress/event-xmas-2026/BELL-COUNTS.md';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
let ng = 0;
const check = (name, ok, extra) => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${extra !== undefined ? ` — ${extra}` : ''}`); if (!ok) ng += 1; };

const screen = read('monster-hero/src/parts/79-screen-xmas-novel.jsx');
const grab = (name) => { const i = screen.indexOf(`const ${name} =`); const j = screen.indexOf('\n};', i); const k = screen.indexOf(';\n', i); return i < 0 ? '' : screen.slice(i, (j > 0 && j < screen.indexOf('\nconst ', i + 10) ? j + 3 : k + 2)); };
const fnSrc = `${grab('XMAS_NOVEL_KANJI_NUM')}\n${grab('xmasNovelBellCountOf')}\nthis.f = xmasNovelBellCountOf;`;
const box = vm.createContext({});
try { vm.runInContext(fnSrc, box); } catch (e) { /* 下で止まる */ }
check('画面の回数の読み方(xmasNovelBellCountOf)が読める', typeof box.f === 'function');
if (typeof box.f !== 'function') process.exit(1);
const countOf = box.f;

// 本文の回数を、画面とは別の書き方で拾う(①の突き合わせ用)
const expectOf = (x) => {
  const t = String(x || '');
  if (/(\d+|十[一二三]?|[一二三四五六七八九])\s*(つめ|つ目|番目)/.test(t) && !/(回|度)/.test(t)) return /1つめ|一つめ/.test(t) ? 1 : null;
  const m = t.match(/(\d+)\s*(回|度|つ)/) || t.match(/(十[一二三]?|[一二三四五六七八九])\s*(回|度|つ)/);
  if (!m) return null;
  const k = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12, 十三: 13 };
  return /^\d+$/.test(m[1]) ? Number(m[1]) : k[m[1]];
};

const ctx = vm.createContext({});
vm.runInContext(`${read('monster-hero/src/parts/79-xmas-novel-script.jsx')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const rows = [];
ctx.S.scenes.forEach((s) => (s.rows || []).forEach((r) => {
  if (!r || typeof r.se !== 'string') return;
  if (r.se !== 'bell' && r.se !== 'F.clock-strike' && !/^(L\.clockChime|L\.bellToll|F\.bell-toll-omen)$/.test(r.se)) return;
  const fromText = countOf(r.x);
  let hits;
  if (r.se === 'bell') hits = Math.max(1, Math.min(13, fromText || r.seN || 1));
  else if (r.se === 'F.clock-strike') hits = Math.max(1, Math.min(13, fromText || r.seN || 1));
  else if (r.se === 'F.bell-toll-omen') hits = (r.seN || 1) >= 3 ? 3 : 1;
  else hits = 1;
  rows.push({ scene: s.id, id: r.id, se: r.se, seN: r.seN || 1, hits, text: String(r.x || '').replace(/\|/g, '｜').slice(0, 60), expect: expectOf(r.x) });
}));
check('鐘・時を打つ行が見つかる', rows.length > 10, `${rows.length}行`);
const bad = rows.filter((r) => (r.se === 'bell' || r.se === 'F.clock-strike') && r.expect && r.expect !== r.hits && !/番目/.test(r.text));
check('① 本文に回数がある行は、その回数だけ打つ', !bad.length, bad.map((r) => `${r.id}: 本文${r.expect}回・打つ${r.hits}回`).join(' / ') || `${rows.filter((r) => r.expect).length}行`);
const titleBell = rows.filter((r) => /番目/.test(r.text));
check('① 「十三番目の鐘」のような題の文は、順番を回数にしない', titleBell.every((r) => r.hits === 1 || countOf(r.text) === null), titleBell.map((r) => r.id).join(' '));

// ②
const synth = read('tools/art-sources/se-library/se-synth.js');
const chime = (() => { const i = synth.indexOf('S.clockChime = '); return synth.slice(i, synth.indexOf('\n  };', i)); })();
check('② 柱時計の鐘の1打は長く鳴り続けない(減り方の時定数 0.75 秒まで)', /Math\.min\(1 \/ d, 0\.75\)/.test(chime));
const lenM = chime.match(/len = trailer \? [\d.]+ : ([\d.]+)/);
check('② 柱時計の鐘の1打の長さが 5 秒まで', !!lenM && Number(lenM[1]) <= 5, lenM ? `${lenM[1]}秒` : '読めない');
check('② 柱時計の鐘は止める口(looper)を返す', /const h = looper\(ctx, master, stops\)/.test(chime) && /return h;/.test(chime));
const toll = (() => { const i = synth.indexOf('S.bellToll = '); return synth.slice(i, synth.indexOf('\n  };', i)); })();
check('② 合成の鐘(bellToll)も止める口を返す', /looper\(ctx, master/.test(toll));
const part = read('monster-hero/src/parts/79-xmas-novel-se.jsx');
check('② 写し(79-xmas-novel-se.jsx)も同じ', part.includes(chime) && part.includes(toll));
check('② 12打の鐘も全部止められる(止める口を 16 まで持つ)', /xmasNovelLibHandles\.slice\(-15\)/.test(part));
// ③
check('③ 場面が変わったら素材庫の音を静かに抜く', /xmasNovelLibStopAll\(0\.8\)/.test(screen) && /const xmasNovelLibStopAll = \(fade\)/.test(part));

// ④ 一覧
const total = rows.reduce((a, r) => a + r.hits, 0);
const label = { bell: '柱時計の鐘(合成)', 'F.clock-strike': '時を打つ(録音から)', 'L.clockChime': '柱時計の鐘(合成)', 'L.bellToll': '合成の鐘', 'F.bell-toll-omen': '不吉な鐘' };
const doc = [
  '# 事件簿の鐘・柱時計が何回打つか(自動で作る一覧)',
  '',
  '<!-- tools/novel/xmas-novel-bell-count-check.js --write が作る。手で直さない -->',
  '',
  '社長(2026-11-30)「柱時計が1回なるとかなのになり続けてる」。',
  '',
  '- 本文に回数がある行(「1回鳴る」「12回」「9つ鳴る」「1度だけ」)は、その回数だけ打つ(画面の `xmasNovelBellCountOf`)。13打まで',
  '- 本文に回数が無い行は、台本の〔音:鐘×N〕の回数(書いていなければ1打)。「十三番目の鐘」のような題・「1つめ」の順番は回数にしない',
  '- 柱時計の鐘は1打が約4秒で消える(前は低い倍音が 6 秒+残響 2.8 秒鳴り続けていた)。打つ間は 1.6 秒(録音の「時を打つ」は 1.7 秒)',
  '- 次の行へ進むと、まだ打っていない分は取りやめる(鳴っている1打はそのまま消えていく)。場面が変わったら、鳴っている分も残響ごと 0.8 秒で静かに抜く',
  '',
  `鐘の行 ${rows.length}・打つ数の合計 ${total}`,
  '',
  '| 場面 | 行 | 音 | 打つ回数 | 本文 |',
  '| --- | --- | --- | --- | --- |',
  ...rows.map((r) => `| ${r.scene} | ${r.id} | ${label[r.se] || r.se} | ${r.hits} | ${r.text} |`),
  '',
].join('\n');
const docPath = path.join(ROOT, DOC);
if (process.argv.includes('--write')) { fs.writeFileSync(docPath, doc); console.log(`書いた: ${DOC}`); }
check('④ 一覧が新しい', fs.existsSync(docPath) && fs.readFileSync(docPath, 'utf8') === doc, '古いときは --write で作り直す');
console.log(ng ? `${ng}件 NG` : 'すべてOK');
process.exit(ng ? 1 : 0);
