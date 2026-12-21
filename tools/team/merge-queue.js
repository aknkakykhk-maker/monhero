// PR を出す前の待ちも見回る。順番表・PR は読むだけ。経過時間だけで順番を移さない。
'use strict';
const source = 'contents/docs/progress/beat-quest-handoff/queue/merge.md?ref=chappy%2Fbeat-quest-handoff';

function minutes(value, now) {
  const time = Date.parse(value.replace(' ', 'T') + ':00+09:00');
  if (!Number.isFinite(time) || new Date(time + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ') !== value)
    throw Error('順番表の日時を確認してください');
  return Math.max(0, Math.floor((now - time) / 60000));
}

function readyMinutes(value, now) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return minutes(value, now);
  // 準備日だけの行は実在する日付か確かめ、経過時間は推測しない。
  minutes(value + ' 00:00', now);
  return null;
}

function inspect(text, now) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.startsWith('|'));
  if (!lines[0]?.startsWith('| 依頼ID | 担当 | 作業枝 | 先端SHA | 準備日時 | 更新日時 | 状態 | PR |') ||
      !lines[1]?.startsWith('| --- |')) throw Error('順番表の見出しを確認してください');
  const waiting = [], active = [];
  let lastMergeMin = null;
  for (const line of lines.slice(2)) {
    const [id, owner, branch, sha, ready, updated, state, pr] = line.slice(2).split(' | ');
    if (state === 'マージ済み') {
      lastMergeMin = Math.min(lastMergeMin ?? Infinity, minutes(updated, now));
      continue;
    }
    if (['保留', '取下げ'].includes(state)) continue;
    if (!line.startsWith('| ') || !id || !owner || !branch || !pr || !/^[0-9a-f]{40}$/.test(sha) || !['処理中', '準備済み'].includes(state))
      throw Error('順番表に読めない行があります');
    if ([...waiting, ...active].some(r => r.id === id || r.branch === branch))
      throw Error('依頼IDまたは作業枝が重複しています');
    (state === '処理中' ? active : waiting).push({
      id, owner, branch, sha, pr, readyMin: readyMinutes(ready, now), updatedMin: minutes(updated, now)
    });
  }
  if (active.length > 1) throw Error('処理中が複数です。送信を止めて窓口で調整してください');
  return { active: active[0] || null, waiting, lastMergeMin };
}

function readTable(gh, slug) {
  const file = gh('repos/' + slug + '/' + source);
  if (!file?.content || file.encoding !== 'base64') throw Error('引き継ぎ枝の順番表を取得できません');
  return Buffer.from(file.content, 'base64').toString('utf8');
}

// 送る直前には表を毎回取り直す。順番を変えたり、古い版を自動的に書き換えたりしない。
function checkTurn(gh, slug, branch, sha, number, who) {
  const text = readTable(gh, slug);
  const { active } = inspect(text, Date.now());
  const rows = text.split(/\r?\n/).filter(l => l.trimStart().startsWith('|'));
  if (!rows.every(l => l.startsWith('| ') && l.endsWith(' |') && l.split(' | ').length === 9))
    throw Error('順番表の行の形を確認してください');
  if (!active || active.branch !== branch) throw Error('自分の作業枝だけが処理中のときに送信してください');
  if (!who?.owner || active.owner !== who.owner || (who.id && who.id !== active.id))
    throw Error('順番表と自分の担当・依頼IDが一致しません');
  const matches = rows.slice(2).map(l => l.split(' | ')).filter(r => r[0] === '| ' + active.id ||
    r[2] === branch || (number && /^\[?#(\d+)\b/.exec(r[7])?.[1] === String(number)));
  if (matches.length !== 1) throw Error('依頼ID・作業枝・PRの重複を確認してください');
  if (active.sha !== sha) throw Error('順番表と手元の先端が違います。最新版の検査後、merge-turn.js refresh で先端を更新してください');
  const pr = number ? '[#' + number + '](https://github.com/' + slug + '/pull/' + number + ')' : '未作成';
  if (active.pr !== pr) throw Error('順番表と作業枝のPR番号が違います。PR作成後は merge-turn.js link で確認してください');
  return { owner: active.owner, id: active.id };
}

function collect(gh, slug, now) {
  try {
    const base = 'repos/' + slug + '/';
    const q = inspect(readTable(gh, slug), now);
    const first = q.active || q.waiting[0];
    if (first) {
      // 表が「未作成」でも、送信後の書き戻し中かもしれない。先頭の枝を直接照合する。
      const head = encodeURIComponent(slug.split('/')[0] + ':' + first.branch);
      const pulls = gh(base + 'pulls?state=open&head=' + head);
      q.pulls = Array.isArray(pulls) ? pulls.map(p => ({
        number: p.number, matches: p.head?.sha === first.sha, autoMerge: p.auto_merge != null
      })) : null;
      // 検査中と、検査が終わった後の待ちを分ける。合否の確認やマージ判断には使わない。
      if (q.active && q.pulls?.length === 1 && q.pulls[0].matches) {
        const data = gh(base + 'actions/workflows/compiled-check.yml/runs?event=pull_request&head_sha=' + first.sha + '&per_page=1');
        const run = data?.workflow_runs?.[0];
        const time = Date.parse(run?.updated_at);
        if (run?.head_sha === first.sha && run.head_branch === first.branch &&
            run.pull_requests?.some(p => p.number === q.pulls[0].number) && Number.isFinite(time)) {
          q.ci = run.status === 'completed' && run.conclusion
            ? { result: run.conclusion, finishedMin: Math.max(0, Math.floor((now - time) / 60000)) }
            : { result: null };
        } else q.ci = null;
      }
    }
    return q;
  } catch (e) { return { error: e.message }; }
}

function format(q) {
  if (q.error) return '最終送信の順番は要確認。' + q.error;
  const first = q.active || q.waiting[0];
  if (!first) return '最終送信の順番待ちなし';
  const lines = ['最終送信　処理中' + Number(!!q.active) + '件、準備済み' + q.waiting.length + '件' +
    (q.lastMergeMin == null ? '' : '、表の最後のマージから' + q.lastMergeMin + '分')];
  const who = row => row.owner + '（' + row.id + '、' +
    (row.readyMin === null ? '準備時刻不明' : '準備から' + row.readyMin + '分') + '）';
  lines.push((q.active ? '処理中 ' : '先頭 ') + who(first) + '　行の更新から' + first.updatedMin + '分');
  const prs = q.pulls?.map(p => '#' + p.number + (p.matches ? '' : ' 表と先端が違う') + (p.autoMerge ? ' 自動マージあり' : ''));
  lines.push('作業枝 ' + first.branch + '　' + (!prs ? 'PRの取得に失敗' : prs.join('、') || '開いているPRなし'));
  if (q.ci === null) lines.push('この先端のGitHub検査は未確認');
  else if (q.ci) lines.push(q.ci.result
    ? 'GitHub検査終了から' + q.ci.finishedMin + '分（' + q.ci.result + '）。担当に確認'
    : 'GitHub検査は未完了');
  const next = q.waiting[q.active ? 0 : 1];
  if (next) lines.push('次 ' + who(next));
  if (!q.active) lines.push('先頭の担当へ確認。応答がなければ窓口で送信・自動マージの停止を確認し、保留と引き継ぎを判断する。');
  return lines.join('\n');
}

module.exports = { inspect, collect, format, source, readyMinutes, checkTurn };
