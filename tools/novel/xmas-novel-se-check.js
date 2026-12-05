// 事件簿の効果音の素材庫(台帳 r1126-115 追記7③)の検査。
//   node tools/novel/xmas-novel-se-check.js          … 見るだけ
//   node tools/novel/xmas-novel-se-check.js --write  … 部品の写し(MH_SE_SYNTH)を素材庫の se-synth.js から写し直す
// ① 79-xmas-novel-se.jsx の「写しここから」〜「写しここまで」が tools/art-sources/se-library/se-synth.js と同じ
// ② 台本の〔音:〕の名前の表(xmas-novel-build.js の SOUND_MARKS)が、素材庫の34の音を全部選べる
// ③ 台本データで使っている合成の音は MH_SE_SYNTH にあり、ファイルの音は monster-hero/audio/se-xmas-<名前>.mp3 にある(不吉な鐘を3回で使うなら三打のファイルも)
// ④ 写したファイルは素材庫のファイルと同じ中身(音は作り直さない・音質を下げない)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const PART = path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-se.jsx');
const LIB = path.join(ROOT, 'tools/art-sources/se-library');
const A = '// ---- 写しここから ----\n';
const B = '// ---- 写しここまで ----\n';
let ng = 0;
const check = (name, ok, extra) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${extra ? ` — ${extra}` : ''}`); if (!ok) ng += 1; };

const synth = fs.readFileSync(path.join(LIB, 'se-synth.js'), 'utf8');
let part = fs.readFileSync(PART, 'utf8');
const a = part.indexOf(A); const b = part.indexOf(B);
if (process.argv.includes('--write') && a >= 0 && b > a) {
  part = part.slice(0, a + A.length) + synth + part.slice(b);
  fs.writeFileSync(PART, part);
  console.log('写し直した: monster-hero/src/parts/79-xmas-novel-se.jsx');
}
const a2 = part.indexOf(A); const b2 = part.indexOf(B);
check('① 部品の合成の写しが素材庫の se-synth.js と同じ', a2 >= 0 && b2 > a2 && part.slice(a2 + A.length, b2) === synth, '違うときは --write で写し直す');

const box = { window: {} }; box.globalThis = box.window;
vm.runInNewContext(synth, box);
const ids = box.window.MH_SE_SYNTH.list.map((x) => x.id);
const files = JSON.parse(fs.readFileSync(path.join(LIB, 'index.json'), 'utf8'));
const fileIds = (Array.isArray(files) ? files : Object.keys(files).map((k) => ({ file: k }))).map((x) => String(x.file || x.id || x.name || '').replace(/\.mp3$/, '')).filter(Boolean);
const build = fs.readFileSync(path.join(ROOT, 'tools/novel/xmas-novel-build.js'), 'utf8');
// Q. = 予約の名前(襲われる場面の音・r1130)。画面が L. と同じ合成の部品で鳴らすので、L. として数える
const marks = new Set([...build.matchAll(/'([LFQ])\.([A-Za-z0-9-]+)'/g)].map((m) => `${m[1] === 'Q' ? 'L' : m[1]}.${m[2]}`));
const missL = ids.filter((id) => !marks.has(`L.${id}`));
const missF = fileIds.filter((id) => id !== 'bell-toll-omen-x3' && !marks.has(`F.${id}`));
check('② 〔音:〕の名前で、合成の音を全部選べる', !missL.length, missL.join(' ') || `${ids.length}個`);
check('② 〔音:〕の名前で、ファイルの音を全部選べる', !missF.length && fileIds.length >= 14, missF.join(' ') || `${fileIds.length}個(三打は「不吉な鐘×3」)`);

const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const used = []; ctx.S.scenes.forEach((s) => (s.rows || []).forEach((r) => { if (r && typeof r.se === 'string' && /^[LF]\./.test(r.se)) used.push({ id: r.id, se: r.se, n: r.seN || 0 }); }));
const badL = used.filter((u) => u.se[0] === 'L' && !ids.includes(u.se.slice(2)));
check('③ 台本の合成の音は MH_SE_SYNTH にある', !badL.length, badL.map((u) => `${u.id}:${u.se}`).join(' ') || `${used.filter((u) => u.se[0] === 'L').length}か所`);
const need = new Set();
used.filter((u) => u.se[0] === 'F').forEach((u) => { const id = u.se.slice(2); need.add(id === 'bell-toll-omen' && u.n >= 3 ? 'bell-toll-omen-x3' : id); });
// 帯の音の表(79-screen-xmas-novel.jsx の XMAS_NOVEL_SE_SEQ・XMAS_NOVEL_SE_ROTATE)から鳴らすファイルも使っている物に数える(r1129 録音)
const screen = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-screen-xmas-novel.jsx'), 'utf8');
const seqPart = (() => { const a = screen.indexOf('const XMAS_NOVEL_SE_ROTATE'); const b = screen.indexOf('\n});', screen.indexOf('const XMAS_NOVEL_SE_SEQ')); return a >= 0 && b > a ? screen.slice(a, b) : ''; })();
const seqFiles = [...new Set([...seqPart.matchAll(/'F\.([a-z0-9-]+)'/g)].map((m) => m[1]))];
seqFiles.forEach((id) => need.add(id));
// 文に合わせて1回鳴らす表(XMAS_NOVEL_SE_ROW)が名指しする録音も使っている物に数える(r1205-055 の入れ替え)
const rowPart = (() => { const a = screen.indexOf('const XMAS_NOVEL_SE_ROW ='); const b = screen.indexOf('\n});', a); return a >= 0 && b > a ? screen.slice(a, b) : ''; })();
[...rowPart.matchAll(/'F\.([a-z0-9-]+)'/g)].forEach((m) => need.add(m[1]));
// 振り子の録音(79-xmas-novel-se.jsx の XMAS_NOVEL_CLOCK_FILES)も使っている物に数える
const seSrc = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-se.jsx'), 'utf8');
const clockPart = (seSrc.match(/const XMAS_NOVEL_CLOCK_FILES = [^\n]*/) || [''])[0];
[...clockPart.matchAll(/'F\.([a-z0-9-]+)'/g)].forEach((m) => need.add(m[1]));
check('③ 帯の音の表から鳴らすファイルの音を数えた', seqFiles.length > 0, `${seqFiles.length}ファイル`);
const noFile = [...need].filter((id) => !fs.existsSync(path.join(ROOT, `monster-hero/audio/se-xmas-${id}.mp3`)));
check('③ 台本のファイルの音は monster-hero/audio/se-xmas-*.mp3 にある', !noFile.length, noFile.join(' ') || `${used.filter((u) => u.se[0] === 'F').length}か所・${need.size}ファイル`);
const placed = fs.readdirSync(path.join(ROOT, 'monster-hero/audio')).filter((f) => /^se-xmas-(?!novel-laugh).+\.mp3$/.test(f));
const diff = placed.filter((f) => { const src = path.join(LIB, f.replace(/^se-xmas-/, '')); return !fs.existsSync(src) || !fs.readFileSync(src).equals(fs.readFileSync(path.join(ROOT, 'monster-hero/audio', f))); });
check('④ 写したファイルは素材庫と同じ中身', !diff.length, diff.join(' ') || `${placed.length}ファイル`);
const unused = placed.filter((f) => !need.has(f.replace(/^se-xmas-|\.mp3$/g, '')));
check('④ 台本で使っていないファイルを配信に置いていない(端末に落とさせない)', !unused.length, unused.join(' '));
process.exit(ng ? 1 : 0);
