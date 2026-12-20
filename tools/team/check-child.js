// フックや手順の検査で、子の標準入出力をそのまま渡す。
// パイプの読み取りが終わらない環境や、子の出力が空になる環境でも同じ入力・出力を検査する。
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

module.exports = function checkChild(command, args, { input = '', cwd, env } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-check-child-'));
  const [from, out, err] = ['in', 'out', 'err'].map(name => path.join(dir, name));
  const stdio = [];
  try {
    fs.writeFileSync(from, input);
    stdio.push(fs.openSync(from, 'r'));
    stdio.push(fs.openSync(out, 'w'));
    stdio.push(fs.openSync(err, 'w'));
    const result = spawnSync(command, args, { cwd, env, stdio });
    if (result.error) throw result.error;
    // spawnSync が既定で受け付ける量を超えた出力は合格にしない。
    if (fs.statSync(out).size + fs.statSync(err).size > 1024 * 1024) throw Error('検査の出力が大きすぎます');
    return { status: result.status, stdout: fs.readFileSync(out, 'utf8'), stderr: fs.readFileSync(err, 'utf8') };
  } finally {
    for (const fd of stdio) fs.closeSync(fd);
    fs.rmSync(dir, { recursive: true, force: true });
  }
};
