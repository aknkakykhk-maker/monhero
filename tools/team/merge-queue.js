// PR を出す前の待ちも見回る。順番表・PR は読むだけ。経過時間だけで順番を移さない。
'use strict';
const source = 'contents/docs/progress/beat-quest-handoff/queue/merge.md?ref=chappy%2Fbeat-quest-handoff';

function minutes(value, now) {
  const time = Date.parse(value.replace(' ', 'T') + ':00+09:00');
  if (!Number.isFinite(time) || new Date(time + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ') !== value)
    throw Error('順番表の日時を確認してください');
  return Math.max(0, Math.floor((now - time) / 60000));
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
      id, owner, branch, sha, pr, readyMin: minutes(ready, now), updatedMin: minutes(updated, now)
    });
  }
  if (active.length > 1) throw Error('処理中が複数です。送信を止めて窓口で調整してください');
  return { active: active[0] || null, waiting, lastMergeMin };
}

function collect(gh, slug, now) {
  try {
    const base = 'repos/' + slug + '/';
    const file = gh(base + source);
    if (!file?.content || file.encoding !== 'base64') throw Error('引き継ぎ枝の順番表を取得できません');
    const q = inspect(Buffer.from(file.content, 'base64').toString('utf8'), now);
    const first = q.active || q.waiting[0];
    if (first) {
      // 表が「未作成」でも、送信後の書き戻し中かもしれない。先頭の枝を直接照合する。
      const head = encodeURIComponent(slug.split('/')[0] + ':' + first.branch);
      const pulls = gh(base + 'pulls?state=open&head=' + head);
      q.pulls = Array.isArray(pulls) ? pulls.map(p => ({
        number: p.number, matches: p.head?.sha === first.sha, autoMerge: p.auto_merge != null
      })) : null;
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
  const who = row => row.owner + '（' + row.id + '、準備から' + row.readyMin + '分）';
  lines.push((q.active ? '処理中 ' : '先頭 ') + who(first) + '　行の更新から' + first.updatedMin + '分');
  const prs = q.pulls?.map(p => '#' + p.number + (p.matches ? '' : ' 表と先端が違う') + (p.autoMerge ? ' 自動マージあり' : ''));
  lines.push('作業枝 ' + first.branch + '　' + (!prs ? 'PRの取得に失敗' : prs.join('、') || '開いているPRなし'));
  const next = q.waiting[q.active ? 0 : 1];
  if (next) lines.push('次 ' + who(next));
  if (!q.active) lines.push('先頭の担当へ確認。応答がなければ窓口で送信・自動マージの停止を確認し、保留と引き継ぎを判断する。');
  return lines.join('\n');
}

module.exports = { inspect, collect, format };
