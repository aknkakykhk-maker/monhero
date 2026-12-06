// 大きさ・場面ごとに「新しいページを開いて同じ手順を通す」ブラウザ検査で、その回を同時に進める部品(2026-12-06 開発部・ブラウザ検査の見直し)。
//
//   const { eachPage } = require('../browser/each-page');
//   await eachPage([[390, 844], [844, 390]], async ([w, h]) => {
//     const page = await browser.newPage({ viewport: { width: w, height: h } });
//     …確かめる(check(...) / console.log(...) は今までどおり)…
//     await page.close();
//   });
//
// 【なぜ要るか】
// 画面を縦・横・小さい端末で順番に開く検査は、1回ごとに起動と演出の待ちがあり、待っている時間がほとんど。
// 順番に回すと「待ち × 大きさの数」かかる(例: お話のモンスターの検査は3つの大きさで約4分)。
// 回は互いに別のページ(別の保存)なので、同時に進めても確かめる中身は変わらない。
//
// 【決めごと】
// ・確かめる項目・判定は変えない。変わるのは「待ちが重なる」ことだけ
// ・出力は元の順のまま。先頭の回はそのまま出し、後ろの回は貯めておいて、前の回が終わったら出す
//   (run-checks.js は OK/NG の行と「控えの行」で落ち方を比べるので、順と字を変えない)
// ・同時に進める数は最大3。箱の混み具合(loadavg ÷ CPUの数)を見て、混んでいれば2、いっぱいなら1つずつ(元の for と同じ)に減らす
//   (MH_CHECK_PAGES=1 で必ず1つずつ。落ちた所を調べるときに使う。MH_CHECK_PAGES=3 で混み具合を見ずに3)
// ・どれかの回が例外で止まったら、新しい回は始めず、動いている回の終わりを待ってから、いちばん前の例外を投げ直す
//   (元の for と同じく、検査は失敗で終わる)
// ・使ってよいのは、回ごとに自分のページを開き、回をまたいで持ち越す変数が無い for だけ
//   (前の回のページ・前の回で貯めた配列を次の回が使う形は、順番のまま残す)
const os = require('os');
const { AsyncLocalStorage } = require('async_hooks');

const als = new AsyncLocalStorage();
const NAMES = ['log', 'info', 'warn', 'error'];
const pending = new Set();   // まだ出していない行を持っている回
let patched = false;

const patchConsole = () => {
  if (patched) return;
  patched = true;
  for (const name of NAMES) {
    const orig = console[name].bind(console);
    console[name] = (...args) => {
      const st = als.getStore();
      if (st && !st.live) st.buf.push([orig, args]); else orig(...args);
    };
  }
  // 途中で process.exit されても、貯めた行を捨てない
  process.on('exit', () => { for (const st of pending) flush(st); });
};

const flush = (st) => { for (const [orig, args] of st.buf) orig(...args); st.buf = []; st.live = true; pending.delete(st); };

// いま同時に進めてよい数。箱が空いていれば上限まで、混んでいれば減らし、いっぱいなら1つずつ(= 元の for と同じ)。
// run-checks.js が検査を4組で同時に回している最中は箱が混むので、そこへさらに重ねて決め打ちの待ちを外させない。
const allowedNow = (max) => {
  const fixed = Number(process.env.MH_CHECK_PAGES);
  if (fixed >= 1) return Math.floor(fixed);
  const perCpu = os.loadavg()[0] / Math.max(1, os.cpus().length);
  return perCpu < 0.75 ? max : perCpu < 1.25 ? Math.min(max, 2) : 1;
};

function eachPage(items, fn, opts = {}) {
  const list = [...items];
  const max = Math.max(1, opts.limit || 3);
  patchConsole();
  const stores = list.map((_, i) => ({ i, buf: [], live: i === 0, done: false }));
  for (const st of stores) if (!st.live) pending.add(st);
  let head = 0, next = 0, running = 0, firstError = null;
  const advance = () => {
    while (head < stores.length && stores[head].done) { head++; if (head < stores.length) flush(stores[head]); }
  };
  return new Promise((resolve, reject) => {
    const finish = () => {
      for (const st of stores) if (pending.has(st)) flush(st);
      if (firstError) reject(firstError.e); else resolve();
    };
    const pump = () => {
      if (running === 0 && (next >= list.length || firstError)) { finish(); return; }
      // 動いている回が無ければ必ず1つ始める(止まらない)。あとは箱の空きを見て足す
      while (next < list.length && !firstError && (running === 0 || running < allowedNow(max))) {
        const i = next++, st = stores[i];
        running++;
        Promise.resolve().then(() => als.run(st, () => fn(list[i], i)))
          .catch((e) => { if (!firstError || i < firstError.i) firstError = { i, e }; })
          .then(() => { st.done = true; running--; advance(); pump(); });
      }
    };
    pump();
  });
}

module.exports = { eachPage };
