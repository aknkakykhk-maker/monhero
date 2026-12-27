// 字が大きく出る端末(字1.2倍)でも、直した所の字が途中で折れたり、枠で切れたりしないかを見張る(2026-12-27 r1226-194 の続き)。
//
//   node tools/browser/text-scale-fit-check.js
//
// 本物の画面を縦 390×844 と折りたたみ 700×820 で開き、字だけを1.2倍にして tools/browser/text-scale-scan.js で拾う。
// 見る所: 戦いの「ステータス」と敵の行動の名前 / HOME の「ミッション」「ギフト」 / モンヒロビートのモード選びの4つの行き先
//         M/B管理・ギフト・ログインボーナスの一覧・設定・プロフィールの見た目・難易度とモード選びの札(時間を縮めるため2組を同時に撮る)
// ほかの所の崩れは「知らせ」に出すだけで、止めない(数えたいときは SHOT_TEXT_SCAN=120 node tools/browser/visual-shoot.js)
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const FIXED = { home: /「(ミッション|ギフト)」/, 'battle-play': /「(ステータス|しっぽビンタ|様子を見ている)」/, 'beat-top': /「(フリーマッチ|プライベート|ダンジョン|ランキング|立ち絵|コメント)」/,
  mb: /「マスモンボックス」/, gift: /「(チケット・[序破急]|セッション券|ログインボーナス)」/, 'login-bonus-list': /「(チケット・序|セッション券|リセットの書|重トレーニング)/, settings: /「BGMアレンジ」/, 'profile-looks': /「フレームなし」/,
  'tactics-diff': /「(全WAVE詳細|ランキング|この難易度で挑戦|敵強度|スコア|Beginner)」/, 'tactics-mode': /「(育てたマスモンなし|絆経験値3倍|このモード専用|強化を選んで)/ };
const ids = Object.keys(FIXED), half = Math.ceil(ids.length / 2);
const shoot = (only, i) => new Promise((resolve) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-text-scale-')); let log = '';
  const run = spawn(process.execPath, [path.join(__dirname, 'visual-shoot.js'), '--sizes', 'tate,fold', '--only', only.join(','), '--out', out],
    { env: { ...process.env, SHOT_TEXT_SCAN: '120', VISUAL_PORT: String(Number(process.env.VISUAL_PORT || 8967) + i) } });
  for (const io of [run.stdout, run.stderr]) io.on('data', (d) => { log = (log + d).slice(-300); });
  run.on('close', () => { let r = null; try { r = JSON.parse(fs.readFileSync(path.join(out, 'results.json'), 'utf8')); } catch (e) { console.log(`NG: 画面を開けなかった — ${log}`); } fs.rmSync(out, { recursive: true, force: true }); resolve(r); });
});
(async () => {
const got = await Promise.all([ids.slice(0, half), ids.slice(half)].map(shoot));
if (got.some((r) => !r)) process.exit(1);
const result = { shots: got.reduce((n, r) => n + r.shots, 0), findings: got.flatMap((r) => r.findings) };
let ng = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) ng++; };
const missing = result.findings.filter((f) => f.kind === '開けなかった').map((f) => `${f.scene}/${f.size}`);
check(`${ids.length * 2}つの画面を全部開けた`, result.shots === ids.length * 2 && missing.length === 0, missing.join(' ') || `${result.shots}枚`);
const found = result.findings.filter((f) => f.kind.startsWith('字の拡大'));
for (const [scene, re] of Object.entries(FIXED)) {
  const bad = found.filter((f) => f.scene === scene && re.test(f.detail));
  check(`${scene}: 字1.2倍でも、直した字が折れない・切れない・はみ出さない`, bad.length === 0, bad.map((f) => `${f.size} ${f.detail}`).join(' / '));
}
found.filter((f) => !FIXED[f.scene].test(f.detail)).forEach((f) => console.log(`知らせ: ${f.scene}/${f.size} ${f.kind} ${f.detail}`));
console.log(ng ? `\n${ng}件 NG` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})();
