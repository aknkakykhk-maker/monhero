#!/usr/bin/env node
// 会話が始まる時のフック(.claude/settings.json の SessionStart)。この会話で打つ node に、本番の Supabase への通信を止める道具
// (tools/ci/no-production.js)を自動で付ける。検査を run-checks.js を通さず直接打った時も、本番へ出さないため(2026-12-23 窓口)。
//
// ・本番の Supabase 宛てだけが「つながらない」になり、「本番の Supabase への通信を止めました」と出る。ほかの通信と、見本の返事はそのまま
// ・わざとつなぐ時: 命令の頭に MH_PRODUCTION_OK=1 を付ける(例 MH_PRODUCTION_OK=1 node tools/xxx.js)。いつもつなぐ道具は no-production.js の ALLOW に理由を書く
// ・道具が無い枝にいる時・道具が壊れている時・ここで失敗した時も、node はふつうに動く(見張り: tools/hooks/no-production-env-check.js)
//   node に直接 --require すると、ファイルが無いだけで node が全部動かなくなるので、枝を替えても残る場所に小さな仲立ちを置く
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');

const TOOL = path.resolve(__dirname, '..', 'ci', 'no-production.js');
const loader = (tool) => `// tools/hooks/no-production-env.js が作った物(手で直さない)
'use strict';
if (process.env.MH_PRODUCTION_OK !== '1') {
  const tool = ${JSON.stringify(tool)};
  try {
    if (require('fs').existsSync(tool)) { process.env.MH_PRODUCTION_SAY = '1'; require(tool); }
  } catch (e) {
    try { require('fs').writeSync(2, '注意: 本番の Supabase への通信を止める道具が読めないので、止めずに進みます(' + tool + ': ' + String(e && e.message).split('\\n')[0] + ')\\n'); } catch (_) {}
  }
}
`;
const shell = (file) => `
# monhero: 本番の Supabase への通信を止める(tools/hooks/no-production-env.js)
if [ -f '${file}' ]; then case "\${NODE_OPTIONS:-}" in *monhero-no-production*) ;; *) export NODE_OPTIONS="\${NODE_OPTIONS:+$NODE_OPTIONS }--require='${file}'" ;; esac; fi
`;
function main(envFile = process.env.CLAUDE_ENV_FILE, home = os.homedir()) {
  if (!envFile) return;
  const dir = path.join(home, '.cache', 'monhero'), file = path.join(dir, 'monhero-no-production.cjs');
  if (!fs.existsSync(home)) return; // 無い場所に作ろうとすると、mkdir が終わらないことがある(/proc など)
  if (/['"\\\s]/.test(file)) return; // NODE_OPTIONS に書けない名前の場所では何もしない
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${file}.${process.pid}`, loader(TOOL)); fs.renameSync(`${file}.${process.pid}`, file); // 書きかけを読ませない
  const now = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : '';
  if (!now.includes('monhero-no-production')) fs.appendFileSync(envFile, shell(file).replace(/--require='([^']*)'/, '--require=$1'));
}
if (require.main === module) { try { main(); } catch (e) { /* 付けられなくても、会話は始める */ } }
module.exports = { main };
