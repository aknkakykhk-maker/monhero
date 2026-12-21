'use strict';
// 窓口の毎時の見回り用。件数と経過時間を調べるだけで、順番・合否を変更しない。
const queue = require('./merge-queue');
const hour = 3600000;
function times(seconds) {
  const a = seconds.slice().sort((x, y) => x - y);
  const n = a.length;
  if (!n) return { n };
  return { n, median: (a[Math.floor((n - 1) / 2)] + a[Math.floor(n / 2)]) / 2, p90: a[Math.ceil(.9 * n) - 1] };
}
function stamp(s) {
  const t = Date.parse(s);
  if (!Number.isFinite(t)) throw Error('GitHubの日時を読めません');
  return t;
}
// 更新順で100件ずつ取得。閉じただけのPRや、後から編集された古いPRを飛ばす。
function recent(read, now) {
  const seen = new Set(), merged = [];
  for (let page = 1; page <= 5; page++) {
    const rows = read(`pulls?base=main&state=closed&sort=updated&direction=desc&per_page=100&page=${page}`);
    if (!Array.isArray(rows)) throw Error('取り込みの記録を取得できません');
    for (const p of rows) {
      if (seen.has(p.number)) throw Error('取得中にPRの並びが変わりました。もう一度確認してください');
      seen.add(p.number);
      if (!p.merged_at) continue;
      const start = stamp(p.created_at), end = stamp(p.merged_at);
      if (!p.head?.ref || !p.head.sha || end < start) throw Error('PRの時刻か先端を確認してください');
      if (end <= now) merged.push({ number: p.number, head: p.head, start, end });
    }
    merged.sort((a, b) => b.end - a.end);
    if (rows.length < 100 || (merged.length >= 20 &&
        stamp(rows.at(-1).updated_at) < Math.min(merged[19].end, now - hour))) return merged;
  }
  throw Error('直近20件と1時間分を確定できません');
}
function summary(text, merged, now) {
  const q = queue.inspect(text, now);
  const rows = text.split(/\r?\n/).filter(l => l.startsWith('| ')).map(l => l.split(' | '));
  const sample = merged.slice(0, 20);
  const prepared = [];
  for (const p of sample) {
    const matched = rows.filter(a => a[6] === 'マージ済み' && a[2] === p.head.ref &&
      a[3] === p.head.sha && a[7]?.startsWith(`[#${p.number}](`));
    if (matched.length !== 1) continue;
    const date = matched[0][4];
    // 分単位の記録。日付だけ、PR後の登録、違う枝や版は推定しない。
    if (queue.readyMinutes(date, now) === null) continue;
    const start = stamp(date.replace(' ', 'T') + ':00+09:00');
    if (start <= p.start) prepared.push(Math.round((p.end - start) / 1000));
  }
  const ages = q.waiting.map(r => r.readyMin).filter(Number.isFinite);
  return {
    active: q.active?.id || null, next: q.waiting[0]?.id || null,
    waiting: q.waiting.length, oldestMin: ages.length ? Math.max(...ages) : null,
    undated: q.waiting.length - ages.length, held: rows.filter(a => a[6] === '保留').length,
    mergedHour: merged.filter(p => p.end > now - hour).map(p => p.number),
    fromPr: times(sample.map(p => (p.end - p.start) / 1000)), fromReady: times(prepared)
  };
}
// PRの作成から取り込みまでに始まった実行を識別する。同じ実行番号でのやり直しは数えない。
// 枝が再利用されていれば時刻で分ける。取り切れない時は回数を推定しない。
function attempts(read, sample) {
  if (!sample.length) return { matched: 0, extra: 0 };
  const since = new Date(Math.min(...sample.map(p => p.start))).toISOString();
  const route = 'actions/workflows/compiled-check.yml/runs?event=pull_request&created=' + encodeURIComponent('>=' + since);
  const runs = new Map();
  for (let page = 1; page <= 5; page++) {
    const data = read(`${route}&per_page=100&page=${page}`);
    if (!Array.isArray(data?.workflow_runs) || !Number.isInteger(data.total_count) || data.total_count > 500) return null;
    for (const r of data.workflow_runs) runs.set(r.id, r);
    if (runs.size === data.total_count) {
      let matched = 0, extra = 0;
      for (const p of sample) {
        const hits = [...runs.values()].filter(r => r.head_branch === p.head.ref &&
          stamp(r.created_at) >= p.start && stamp(r.created_at) <= p.end);
        if (!hits.some(r => r.head_sha === p.head.sha)) continue;
        matched++;
        extra += hits.length - 1;
      }
      return { matched, extra };
    }
    if (data.workflow_runs.length < 100) return null;
  }
  return null;
}
function collect(gh, slug, now) {
  const read = route => gh('repos/' + slug + '/' + route);
  const f = read(queue.source);
  if (f?.encoding !== 'base64' || !f.content) throw Error('順番表を取得できません');
  const merged = recent(read, now);
  const result = summary(Buffer.from(f.content, 'base64').toString('utf8'), merged, now);
  result.attempts = attempts(read, merged.slice(0, 20));
  return result;
}
function format(x) {
  const min = s => Math.round(s / 6) / 10 + '分';
  const describe = v => v.n ? `${v.n}件の中央値${min(v.median)}、遅い1割の境目${min(v.p90)}` : '該当記録なし';
  const out = [
    `直近1時間にmainへ ${x.mergedHour.length}件 ${x.mergedHour.map(n => '#' + n).join(' ')}`.trim(),
    `処理中 ${x.active || 'なし'}、次 ${x.next || 'なし'}。準備済み${x.waiting}件、保留${x.held}件`,
    `直近のPR作成から取り込みまで ${describe(x.fromPr)}`,
    `うち準備日時から取り込みまで ${describe(x.fromReady)}（順番待ちと再確認を含む）`
  ];
  const a = x.attempts;
  out.push(a?.matched ? '実行記録を照合した' + a.matched + '件で追加の検査' + a.extra + '回（別の実行番号だけ）' : '追加の検査回数は未確認');
  if (x.waiting) {
    out.push(`準備済みで最も古い記録 ${x.oldestMin === null ? '不明' : x.oldestMin + '分前'}（時刻不明${x.undated}件）`);
    if (!x.active) out.push('処理中が空いています。先頭の担当に状況を確認してください');
    if (!x.mergedHour.length) out.push('待ちがあり1時間取り込みなし。検査・再確認・順番を切り分けてください');
  }
  return out.join('\n');
}
module.exports = { times, recent, summary, attempts, collect, format };
