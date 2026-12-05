// 事件簿の環境音の割り当ての検査(台帳 r1126-115 追記11②・社長「無音場面を環境音でそれっぽくする場所も増やして」)。
//   node tools/novel/xmas-novel-ambient-check.js
// 台本の全行で、背景から決まる環境音(xmasNovelAmbientOf)を数え、
//   ① どの環境音も 14-audio.jsx の層の表(NV_AMB_LAYERS)にある ② 選ぶのを待つ間の差し替え先も表にある
//   ③ 読む場面(外側・エンドの札を除く)で環境音が無い行がない ④ ペンションに着いた場面(C1-2)の曲が山道(C1-1)と違う(追記11④)
//   ⑤ 2026-11-29 社長「BGMを多く使いすぎてる」: ゲームの中の読む場面で曲が鳴る行が 25% 以下・「ここぞ」の表の場面がすべて台本にある
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const P = path.join(ROOT, 'monster-hero/src/parts');
let ng = 0;
const check = (name, ok, extra) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${extra !== undefined ? ` — ${extra}` : ''}`); if (!ok) ng += 1; };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(P, '79-xmas-novel-script.jsx'), 'utf8') + ';this.S = XMAS_NOVEL_SCRIPT;', ctx);
const src = fs.readFileSync(path.join(P, '79-screen-xmas-novel.jsx'), 'utf8');
const piece = (name, endMark) => {
  const i = src.indexOf(`const ${name} =`); if (i < 0) throw new Error(`見つからない: ${name}`);
  const e = src.indexOf('\n', i); if (src.slice(i, e).trim().endsWith(');')) return src.slice(i, e + 1);
  const j = src.indexOf(endMark, i); return src.slice(i, j + endMark.length);
};
vm.runInContext([
  piece('XMAS_NOVEL_BG_SHIFT', '\n});'), piece('XMAS_NOVEL_SOUND_TRY', '\n});'), piece('XMAS_NOVEL_BGM_SWAP', '\n});'), piece('XMAS_NOVEL_AMBIENT_SCENE', '\n});'), piece('XMAS_NOVEL_AMBIENT_NO_CLOCK', '\n});'),
  piece('XMAS_NOVEL_BGM_SCENE', '\n});'), piece('XMAS_NOVEL_BGM_SHIFT', '\n});'), piece('XMAS_NOVEL_VOCAL_BGM', '\n});'),
  piece('XMAS_NOVEL_BGM_CUE', '\n});'), piece('xmasNovelBgmCued', 'XMAS_NOVEL_BGM_CUE, scene.id));'),
  piece('xmasNovelSceneBgName', '\n};'), piece('xmasNovelAmbientOf', '\n};'), piece('xmasNovelBgmAt', '\n};'),
  'this.f = { xmasNovelSceneBgName, xmasNovelAmbientOf, xmasNovelBgmAt, XMAS_NOVEL_AMBIENT_NO_CLOCK, XMAS_NOVEL_BGM_CUE };',
].join('\n'), ctx);
const { xmasNovelSceneBgName, xmasNovelAmbientOf, xmasNovelBgmAt, XMAS_NOVEL_AMBIENT_NO_CLOCK, XMAS_NOVEL_BGM_CUE } = ctx.f;
const audio = fs.readFileSync(path.join(P, '14-audio.jsx'), 'utf8');
const m = audio.match(/const NV_AMB_LAYERS = \{([\s\S]*?)\n\s*\};/);
check('14-audio.jsx に環境音の層の表(NV_AMB_LAYERS)がある', !!m);
const kinds = new Set(m ? [...m[1].matchAll(/(\w+):\s*\[/g)].map((x) => x[1]) : []);
const count = {}; const silent = [];
ctx.S.scenes.forEach((sc) => (sc.rows || []).forEach((r, i) => {
  const bg = xmasNovelSceneBgName(sc, i); const k = xmasNovelAmbientOf(sc, bg);
  count[k] = (count[k] || 0) + 1;
  if (k === 'none' && !sc.outside && bg && !/助手たち|monhero_/.test(bg)) silent.push(`${sc.id}:${r.id}`);
}));
const unknown = Object.keys(count).filter((k) => k !== 'none' && !kinds.has(k));
check('台本で使う環境音がすべて層の表にある', unknown.length === 0, unknown.join(' ') || undefined);
const waitBad = Object.values(XMAS_NOVEL_AMBIENT_NO_CLOCK).filter((k) => k !== 'none' && !kinds.has(k));
check('選ぶのを待つ間の差し替え先が層の表にある', waitBad.length === 0, waitBad.join(' ') || undefined);
check('読む場面で環境音が無い行がない', silent.length === 0, silent.slice(0, 5).join(' ') || undefined);
const s1 = ctx.S.scenes.find((s) => s.id === 'C1-1'), s2 = ctx.S.scenes.find((s) => s.id === 'C1-2');
const b1 = xmasNovelBgmAt(s1, 0), b2 = xmasNovelBgmAt(s2, 0);
check('ペンションに着いた場面(C1-2)で曲が替わる', !!b2 && b1 !== b2 && b2 !== 'silence', `${b1} → ${b2}`);
let inRows = 0, inMusic = 0;
ctx.S.scenes.forEach((sc) => {
  if (sc.outside || sc.ending || /^END-/.test(sc.id) || /助手たち|monhero_/.test(String(sc.bg || ''))) return;
  (sc.rows || []).forEach((r, i) => { inRows += 1; const k = xmasNovelBgmAt(sc, i); if (k && k !== 'silence') inMusic += 1; });
});
const ratio = inRows ? inMusic / inRows : 0;
check('ゲームの中の読む場面で曲が鳴る行が 25% 以下(ほかは環境音と効果音)', ratio <= 0.25, `${inMusic}/${inRows} 行 = ${(ratio * 100).toFixed(1)}%`);
const ids = new Set(ctx.S.scenes.map((s) => s.id));
const missing = Object.keys(XMAS_NOVEL_BGM_CUE).filter((id) => !ids.has(id));
check('「ここぞ」の表(XMAS_NOVEL_BGM_CUE)の場面がすべて台本にある', missing.length === 0, missing.join(' ') || undefined);
console.log('環境音の行数:', Object.entries(count).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' / '));
if (ng) { console.log(`NG ${ng} 件`); process.exit(1); }
console.log('OK: 事件簿の環境音の割り当て');
