// 引き継ぎの枝の1ファイルを、小さな専用の置き場(tools/out/handoff.git)で読み書きする。
// 枝をふつうに取り寄せると数GBになり、GitHub の contents への書き込みはこの環境では 403 で断られる(2026-12-22 マージ係4・キソクくん)。
// 最新の1コミットの一覧だけを取り(中身は使う物だけ)、1ファイルを替えたコミットを、通常の早送り push で送る。強制はしない。
// 読んだ後にほかの人が進めていたら push が断られるので、上書きにはならない。
'use strict';
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function handoffFile({ url, branch, file, dir = path.join(__dirname, '../out/handoff.git') }) {
  const ref = `refs/handoff/p${process.pid}`;
  const git = (args, opt) => spawnSync('git', ['--git-dir', dir, ...args], { encoding: 'utf8', timeout: 60000, maxBuffer: 64 << 20, ...opt });
  const must = (args, opt) => { const r = git(args, opt); if (r.status !== 0) throw Error(`引き継ぎの枝の git が止まりました(${args[0]}) ${(r.stderr || '').trim().slice(0, 300)}`); return r.stdout; };
  let seen;
  return {
    get() {
      if (!fs.existsSync(path.join(dir, 'HEAD'))) { fs.mkdirSync(path.dirname(dir), { recursive: true }); must(['init', '-q', '--bare', dir]); }
      git(['config', 'remote.origin.url', url]);
      git(['config', 'remote.origin.promisor', 'true']);
      git(['config', 'remote.origin.partialclonefilter', 'blob:none']);
      must(['fetch', '-q', '--depth=1', '--filter=blob:none', 'origin', `+refs/heads/${branch}:${ref}`]);
      seen = must(['rev-parse', ref]).trim();
      must(['update-ref', '-d', ref]);
      return { commit: seen, sha: must(['rev-parse', `${seen}:${file}`]).trim(), text: must(['show', `${seen}:${file}`]) };
    },
    put(text, sha, message) {
      if (!seen || must(['rev-parse', `${seen}:${file}`]).trim() !== sha) throw Error('読んだ版と違います。表を読み直してください');
      const index = path.join(dir, `index-${process.pid}`), env = { ...process.env, GIT_INDEX_FILE: index };
      for (const who of ['AUTHOR', 'COMMITTER']) { env[`GIT_${who}_NAME`] ||= 'monhero'; env[`GIT_${who}_EMAIL`] ||= 'noreply@anthropic.com'; }
      try {
        must(['read-tree', seen], { env });
        const blob = must(['hash-object', '-w', '--stdin'], { input: text }).trim();
        must(['update-index', '--cacheinfo', `100644,${blob},${file}`], { env });
        const commit = must(['commit-tree', must(['write-tree', '--missing-ok'], { env }).trim(), '-p', seen, '-m', message], { env }).trim();
        const r = git(['push', '-q', 'origin', `${commit}:refs/heads/${branch}`]);
        if (r.status !== 0) throw Error(/non-fast-forward|fetch first|stale info|cannot lock ref|failed to update ref/i.test(r.stderr) ? '先にほかの人が更新しました。もう一度打ってください' : `送れませんでした ${(r.stderr || '').trim().slice(0, 300)}`);
        return commit;
      } finally { fs.rmSync(index, { force: true }); }
    },
  };
}
module.exports = { handoffFile };
