#!/usr/bin/env node
'use strict';
// 本体を読み込む検査が、用を終えたらプロセスごと抜けるかを見張る(2026-11-07)。
//   #4832 で本体に「1コマごとに自分を呼び直す見張り」(10-core.jsx)が入り、harness の loadDyeModule で読み込む検査が
//   「すべてOK」と出たあと終わらず、run-checks が600秒の時間切れになった(種族チャレンジ・更新履歴のまとまり の検査など)。
//   ここでは本体を読み込むだけの小さなプロセスを立て、決めた秒数のうちに自分で抜けるかを見る。
//   落ちたら: 本体の読み込み時に、止まらないタイマー・繰り返し(setInterval・自分を呼び直す setTimeout / requestAnimationFrame)が
//   増えていないか、harness の代わりの関数が unref しているかを見る
//   秒数は「読み込みが終わってから」数える(2026-12-26)。CI では本体の変換(24MB)を毎回いちからするので、混んだ台では読み込みだけで90秒を超え、
//   止まらないタイマーが無くても落ちていた
const { spawn } = require('child_process');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const LOAD_MS = 400000, EXIT_MS = 30000;
const t0 = Date.now(), sec = (ms) => Math.round(ms / 100) / 10;
let out = '', err = '', loadedAt = 0, late = '';
const child = spawn(process.execPath, ['-e', "require('./tools/harness').loadDyeModule(); console.log('loaded')"], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
const stop = (why) => { late = why; child.kill('SIGKILL'); };
let timer = setTimeout(() => stop('読み込み'), LOAD_MS);
child.stderr.on('data', (d) => { err += d; });
child.stdout.on('data', (d) => {
  out += d;
  if (!loadedAt && /loaded/.test(out)) { loadedAt = Date.now(); clearTimeout(timer); timer = setTimeout(() => stop('抜ける'), EXIT_MS); }
});
child.on('close', (status) => {
  clearTimeout(timer);
  const exited = !!loadedAt && !late && status === 0;
  console.log(`${loadedAt ? 'OK' : 'NG'}: 本体を読み込める(${sec((loadedAt || Date.now()) - t0)}秒)${loadedAt ? '' : late ? ` — ${LOAD_MS / 1000}秒たっても終わらない` : ` — ${err.slice(0, 300)}`}`);
  if (loadedAt) console.log(`${exited ? 'OK' : 'NG'}: 読み込んだあと、プロセスが自分で抜ける(${sec(Date.now() - loadedAt)}秒・上限${EXIT_MS / 1000}秒)${exited ? '' : late ? ' — 止まらないタイマーが残っている見込み' : ` — 終わりのコード ${status} ${err.slice(0, 200)}`}`);
  console.log(exited ? '\nすべてOK' : '\nNGがあります');
  process.exit(exited ? 0 : 1);
});
