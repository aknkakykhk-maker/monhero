// 順番表から、もう待っていない行を自動で外す。残った行が先頭に居座り、後ろの PR が進めなくなるのを防ぐ(2026-12-24 #10754 の行で75分止まった)。
//   node tools/team/merge-turn.js sweep            … 外れる行を見るだけ
//   node tools/team/merge-turn.js sweep --write    … 外す。ready・take・resume の --write の前にも自動で通る
//
// 外すのは GitHub で確かめられた時だけ。時間がたっただけの行・読めなかった行・PR の先端に無い続きがある行は動かさない。
//   ・行の先端が main に入った、または PR がマージされた → マージ済み
//   ・PR がマージされずに閉じた                         → 保留(行は消さない。続けるなら resume で末尾へ)
//   ・開いている束の PR に入った                         → 保留(束待ち)。束が main に入ればマージ済み、束が閉じれば準備済みに戻る
'use strict';
const { inspect } = require('./merge-queue');
const BUNDLE = /^claude\/(merge-batch|batch|bundle)-/;
const MARK = /【自動: 束 #(\d+) に入った】/g;
const stampOf = ms => new Date(ms + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
const bundleOf = note => Number([...note.matchAll(MARK)].at(-1)?.[1]) || null;

// 1行の行き先を決める(純粋な関数)。f: { inMain, pr(枝か番号の PR), prHasRow(PR の先端が行の先端を含む), bundles(行を含む開いた束の番号), bundle(前に入った束の PR) }
function judge({ state, sha, bundle }, f) {
  const waiting = state === '保留' && bundle;
  if (!['準備済み', '処理中'].includes(state) && !waiting) return null;
  const merged = f.pr?.merged_at && (f.pr.head.sha === sha || f.prHasRow);
  // 処理中の行は、枝を作ったばかりで先端が main と同じ事がある。PR のマージを確かめた時だけ済みにする
  if (merged || (f.inMain && state !== '処理中')) return { state: 'マージ済み', at: merged ? Date.parse(f.pr.merged_at) : null, note: merged ? `#${f.pr.number} は main に入った` : '先端が main に入っている' };
  if (f.pr?.state === 'closed' && !f.pr.merged_at && (f.pr.head.sha === sha || f.prHasRow)) return waiting ? null : { state: '保留', note: `#${f.pr.number} は閉じている。続けるなら resume で末尾へ` };
  if (waiting) return f.bundle?.state === 'closed' && !f.bundle.merged_at && !f.bundles?.length ? { state: '準備済み', note: `束 #${bundle} は入らずに閉じたので、列に戻した` } : null;
  // 処理中の行は、本人が送っている途中なので束では動かさない
  if (state === '準備済み' && f.bundles?.length) return { state: '保留', note: `束 #${f.bundles[0]} に入った` };
  return null;
}

// text と、行ごとの事実を返す facts(row) から、新しい表を作る。ほかの行と列の形には触らない
function sweep(text, facts, now = Date.now()) {
  const lines = text.split('\n'), moved = [];
  let head = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith('| ') || ++head <= 2) continue;
    const c = lines[i].split(' | ');
    if (c.length !== 9 || !lines[i].endsWith(' |') || !/^[0-9a-f]{40}$/.test(c[3])) continue; // 読めない行の扱いは今までの確かめに任せる
    const row = { id: c[0].slice(2), ref: c[2], sha: c[3], state: c[6], number: Number(/^\[?#(\d+)\b/.exec(c[7])?.[1]) || null, bundle: bundleOf(c[8]) };
    if (!['準備済み', '処理中'].includes(row.state) && !(row.state === '保留' && row.bundle)) continue;
    const to = judge(row, facts(row));
    if (!to) continue;
    // 「表の最後のマージから何分」を狂わせないよう、マージの時刻が分からない時は元の更新日時を残す
    if (to.state !== 'マージ済み') c[5] = stampOf(now); else if (to.at) c[5] = stampOf(to.at);
    c[6] = to.state;
    c[8] = c[8].slice(0, -2) + `【自動: ${to.note}】 |`;
    lines[i] = c.join(' | ');
    moved.push({ id: row.id, from: row.state, ...to });
  }
  const result = lines.join('\n');
  if (moved.length) inspect(result, now);
  return { text: result, moved };
}

// GitHub から事実を読む。読めない物は「分からない」のままにして、行を動かさない
function reader(gh, slug, log = () => {}) {
  const base = `repos/${slug}/`, memo = new Map();
  const ask = p => {
    if (!memo.has(p)) { let v = null; try { v = gh(base + p); } catch (e) { log(`※読めないので動かしません: ${p.split('?')[0]}(${String(e.stderr || e.message).trim().split('\n')[0].slice(0, 120)})`); } memo.set(p, v); }
    return memo.get(p);
  };
  // a が b を含む。page=2 にすると、大きい差分の一覧が付かない
  const has = (a, b) => a === b || ask(`compare/${a}...${b}?per_page=1&page=2`)?.ahead_by === 0;
  return row => {
    if (row.state !== '処理中' && has('main', row.sha)) return { inMain: true };
    let pr = row.number ? ask(`pulls/${row.number}`) : null;
    if (!row.number) {
      const all = ask(`pulls?state=all&per_page=20&head=${encodeURIComponent(slug.split('/')[0] + ':' + row.ref)}`) || [];
      pr = all.find(p => p.state === 'open') || all[0] || null; // 開いている物があれば、前に閉じた物は見ない
    }
    if (pr && (pr.head?.ref !== row.ref || pr.base?.ref !== 'main')) pr = null;
    const f = { inMain: false, pr, prHasRow: !!pr && pr.state === 'closed' && has(pr.head.sha, row.sha), bundles: [] };
    if (row.bundle) f.bundle = ask(`pulls/${row.bundle}`);
    if (row.state !== '処理中') f.bundles = (ask('pulls?state=open&base=main&per_page=100') || [])
      .filter(p => BUNDLE.test(p.head.ref) && p.head.ref !== row.ref && p.head.repo?.full_name === slug && has(p.head.sha, row.sha)).map(p => p.number);
    return f;
  };
}

// store は handoff-file の読み書き。ほかの人の更新とぶつかったら読み直す
function run({ store, gh, slug, write, log = console.log, now = Date.now }) {
  const facts = reader(gh, slug, log);
  for (let i = 0; ; i++) {
    const cur = store.get(), r = sweep(cur.text, facts, now());
    for (const m of i ? [] : r.moved) log(`${write ? '列から動かす' : '動かせる行'}: ${m.id} ${m.from} → ${m.state}(${m.note})`);
    if (!write || !r.moved.length) return r;
    try { store.put(r.text, cur.sha, `順番表の片づけ ${r.moved.map(m => m.id).join('・')}`.slice(0, 80)); return r; } catch (e) { if (!/先にほかの人が更新/.test(e.message) || i >= 4) throw e; }
  }
}
module.exports = { judge, sweep, reader, run };
