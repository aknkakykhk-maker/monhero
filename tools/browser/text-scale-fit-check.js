// 字が大きく出る端末(字1.2倍)でも、直した所の字が途中で折れたり、枠で切れたりしないかを見張る(2026-12-27 r1226-194 の続き)。
//
//   node tools/browser/text-scale-fit-check.js
//
// 本物の画面を縦 390×844 と折りたたみ 700×820 で開き、字だけを1.2倍にして tools/browser/text-scale-scan.js で拾う。
// 見る所: 戦いの「ステータス」と敵の行動の名前 / HOME の「ミッション」「ギフト」 / モンヒロビートのモード選びの4つの行き先
// ほかの所の崩れは「知らせ」に出すだけで、止めない(数えたいときは SHOT_TEXT_SCAN=120 node tools/browser/visual-shoot.js)
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const FIXED = { home: /「(ミッション|ギフト)」/, 'battle-play': /「(ステータス|しっぽビンタ|様子を見ている)」/, 'beat-top': /「(フリーマッチ|プライベート|ダンジョン|ランキング|立ち絵|コメント)」/ };
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-text-scale-'));
const run = spawnSync(process.execPath, [path.join(__dirname, 'visual-shoot.js'), '--sizes', 'tate,fold', '--only', Object.keys(FIXED).join(','), '--out', out],
  { env: { ...process.env, SHOT_TEXT_SCAN: '120', VISUAL_PORT: process.env.VISUAL_PORT || '8967' }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
let result = null; try { result = JSON.parse(fs.readFileSync(path.join(out, 'results.json'), 'utf8')); } catch (e) { /* 下で NG にする */ }
fs.rmSync(out, { recursive: true, force: true });
if (!result) { console.log(`NG: 画面を開けなかった — ${String(run.stderr || run.stdout).slice(-300)}`); process.exit(1); }
let ng = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) ng++; };
const missing = result.findings.filter((f) => f.kind === '開けなかった').map((f) => `${f.scene}/${f.size}`);
check('6つの画面を全部開けた', result.shots === 6 && missing.length === 0, missing.join(' ') || `${result.shots}枚`);
const found = result.findings.filter((f) => f.kind.startsWith('字の拡大'));
for (const [scene, re] of Object.entries(FIXED)) {
  const bad = found.filter((f) => f.scene === scene && re.test(f.detail));
  check(`${scene}: 字1.2倍でも、直した字が折れない・切れない・はみ出さない`, bad.length === 0, bad.map((f) => `${f.size} ${f.detail}`).join(' / '));
}
found.filter((f) => !FIXED[f.scene].test(f.detail)).forEach((f) => console.log(`知らせ: ${f.scene}/${f.size} ${f.kind} ${f.detail}`));
console.log(ng ? `\n${ng}件 NG` : '\nすべてOK'); process.exit(ng ? 1 : 0);
