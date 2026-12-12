// 更新履歴の日付と並び順を見張る。
//
//   node tools/boot/changelog-order-check.js
//
// 2026-09-07・ユーザー指摘「更新履歴の時間とか並ぶ順番がおかしい」。
//
// 起きていたことは3つ。
//   ① 未来の日付が12件あった(2026-09-08。実際のコミットは 2026-09-06)。
//      1時間刻みの連番で機械的に振られていて、実際の作業時刻とも無関係だった
//   ② data/changelog.js の書いてある順が日付の降順になっていなかった
//   ③ data/rhythm-step3-release.js が起動時に CHANGELOG.unshift で
//      2026-09-04 の項目を先頭へ差し込むため、書いてある順に頼ると
//      その項目がいつまでも「最新」として並んでいた
//
// ③があるので、**並び順は表示側(CHANGELOG_ENTRIES)で日付順に決める**のが正しい。
// この検査は「その並べ替えが残っているか」と「未来日付・逆転が無いか」を見る。
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const changelogPath = path.join(root, 'monster-hero/data/changelog.js');
const changelog = fs.readFileSync(changelogPath, 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// ---- 日付そのもの ----
const entries = [];
const re = /date:\s*"([^"]+)"/g;
let m;
while ((m = re.exec(changelog)) !== null) entries.push({ date: m[1], at: m.index });
check('日付を読めた', entries.length > 0, `${entries.length}件`);

// 書式は "YYYY-MM-DD HH:MM" で固定。文字列のまま比べられるようにするための約束
const BAD_FORMAT = entries.filter(e => !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(e.date));
check('日付の書式がそろっている', BAD_FORMAT.length === 0,
  BAD_FORMAT.slice(0, 3).map(e => e.date).join(' / '));

// ★未来の日時を書かない。実際より先にすると、その項目がいつまでも一覧の先頭に居座る。
//   ★★2026-09-07・ユーザー指摘「更新情報の時間がおかしい / さっき直したんじゃないの？ /
//     ちゃんとリアルタイムで合わせて」。1回目の修正では**日付(YYYY-MM-DD)だけ**を比べていたため、
//     同じ日の未来時刻(いま17時なのに 23:30 / 21:00 / 20:40 …)を8件見逃していた。
//     日付ではなく**日時**で比べる。
const nowJst = (() => {
  const d = new Date(Date.now() + 9 * 3600 * 1000); // JST
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
})();
// ★例外は「時刻で出し入れする項目」だけ。visibleFrom を持ち、date がその時刻とぴったり同じもの
//   (RHYTHM_EVENT_PLAYBOOK.md §3「date も出はじめる時刻にする」・§8「開始時刻より前に公開してよい」)。
//   一覧に出はじめるのは visibleFrom の時刻なので、それまで先頭に居座ることはない。
//   date と visibleFrom が1分でも違えば例外にしない(書いた時刻をごまかす逃げ道にしない)。
//   2026-09-28 にビートPアップキャンペーン(18:00開始)を16時台に公開するときに足した
const toJstText = (iso) => {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  const d = new Date(t + 9 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
};
const scheduledAt = (at) => {
  const end = changelog.indexOf('\n  },', at);
  const body = changelog.slice(at, end < 0 ? undefined : end);
  const v = body.match(/visibleFrom:\s*'([^']+)'/);
  return v ? toJstText(v[1]) : null;
};
const isScheduled = (e) => scheduledAt(e.at) === e.date;
const future = entries.filter(e => e.date > nowJst && !isScheduled(e));
check('未来の日時がない', future.length === 0,
  `${future.length}件${future.length ? `(例: ${future[0].date} / いまは ${nowJst})` : ''}`);

// ★日時は「そのエントリが入ったコミットの時刻(JST)」に合わせる。
//   適当な連番(21:00 / 20:40 / 20:10 …)を振ると、実際の作業時刻とずれていく。
//   git のコミット日時と突き合わせ、1時間以上ずれているものを拾う。
//   (git が使えない環境ではこの確認だけ飛ばす)
try {
  const { execFileSync } = require('child_process');
  // コミット時刻は UNIX 秒(%at)で受け取り、こちらで日本時間へ直す。git の --date=format: は実行環境の
  // 時間帯で出るので、UTC の環境(CI・サンドボックス)では全項目が9時間ずれて 150件のNGになった(2026-09-07)。
  const jst = sec => { const d = new Date(sec * 1000 + 9 * 3600 * 1000); const p = n => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };
  // 親の数も取る(%P)。マージコミットで初めて現れた項目は照合しない(下の理由)。
  // ★見る履歴は origin/main に無いコミットだけ(2026-12-06 社長「最近検査にめちゃくちゃ時間掛かってるけど全部必要なやつ？」)。
  //   下で「origin/main にある項目は照合しない」ので、main の履歴は答えに効かない。なのに全履歴(数千コミット)の
  //   2MB の差分を1つずつ git show していて、全部の履歴を取る CI(fetch-depth: 0)では 600 秒の上限で打ち切られていた。
  //   origin/main が無いとき(取っていない環境)だけ、前と同じく全履歴を見る。
  let range = [];
  try { execFileSync('git', ['rev-parse', '--verify', '--quiet', 'origin/main^{commit}'], { cwd: root, stdio: 'ignore' }); range = ['origin/main..HEAD']; } catch {}
  const log = execFileSync('git', ['log', '--reverse', '--format=%H %at %P', ...range,
    '--', 'monster-hero/data/changelog.js'], { cwd: root, encoding: 'utf8' }).trim().split('\n');
  // 浅い clone(サンドボックス・CI の fetch-depth)では、いちばん古いコミットがファイルの全行を「追加」した
  // 扱いになり、そこにある項目はすべてそのコミットの時刻と比べられて全件NGになる(2026-09-07・149件)。
  // 浅い clone のときは、その境界のコミット(.git/shallow に並ぶ物)で初めて現れた項目は照合しない(それより新しい項目は照合する)。
  const boundary = new Set();
  try {
    if (execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: root, encoding: 'utf8' }).trim() === 'true') {
      const shallowFile = path.resolve(root, execFileSync('git', ['rev-parse', '--git-path', 'shallow'], { cwd: root, encoding: 'utf8' }).trim());
      for (const sha of fs.readFileSync(shallowFile, 'utf8').split('\n')) if (sha.trim()) boundary.add(sha.trim());
    }
  } catch {}
  const timeOf = new Map();
  for (const line of log) {
    if (!line.trim()) continue;
    const [sha, at, ...parents] = line.split(' ');
    // ★別のブランチで書かれた項目を取り込んだマージは、その項目が「初めて現れた」場所に
    //   なってしまう。取り込んだ時刻と、実際に書かれた時刻は当然ずれる(2026-09-13に踏んだ。
    //   別セッションが 14:54 に書いた項目が、こちらのマージ 16:25 と比べられてNGになった)。
    //   マージで入ってきた項目は「こちらで書いたもの」ではないので照合しない。
    const merged = parents.length >= 2;
    const when = (boundary.has(sha) || merged) ? null : jst(Number(at));
    const diff = execFileSync('git', ['show', sha, '--format=', '-U0', '--', 'monster-hero/data/changelog.js'],
      { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    for (const m2 of diff.matchAll(/^\+.*?title:'((?:[^'\\]|\\.)*)'/gm)) {
      if (!timeOf.has(m2[1])) timeOf.set(m2[1], when);
    }
    // 日時と題の組が初めて書かれた時刻も覚える。公開の時に日時を実時刻へ書き直した項目(社長の合図を待って出す体験版など)は、
    //   題が初めて現れた時刻ではなく、その日時を書いた時刻と比べる(2026-12-13 #9773 で踏んだ)
    for (const m2 of diff.matchAll(/^\+.*?date: "([^"]+)".*?title:'((?:[^'\\]|\\.)*)'/gm)) {
      const k = `${m2[2]}\u0000${m2[1]}`;
      if (!timeOf.has(k)) timeOf.set(k, when);
    }
  }
  // ★すでに公開済み(origin/main にある)の項目は照合しない。
  //   他のブランチで書かれた項目は、こちらの履歴では「取り込んだとき」に現れるので、
  //   実際に書かれた時刻と食い違う。見たいのは**いま自分が書いた項目**の日時が
  //   実時刻かどうかなので、main に無いものだけを照合すれば足りる(2026-09-13)。
  let published = '';
  try { published = execFileSync('git', ['show', 'origin/main:monster-hero/data/changelog.js'],
    { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch {}
  const drift = [];
  for (const m2 of changelog.matchAll(/(date: "([^"]+)"[^\n]*?)title:'((?:[^'\\]|\\.)*)'/g)) {
    const [, head, date, title] = m2;
    const real = timeOf.has(`${title}\u0000${date}`) ? timeOf.get(`${title}\u0000${date}`) : timeOf.get(title);
    if (!real) continue;
    if (published && published.includes(`title:'${title}'`)) continue;
    // ★公開済みの項目のタイトルを直しただけのもの(CLAUDE.md ⑤「前に書いたお知らせも直す」)は、
    //   タイトルで見分けると「新しく書いた項目」に見えてしまう。日時・種類・話題まで同じ行が
    //   公開済みにあれば、それは前からある項目なので照合しない(2026-09-26 に踏んだ)
    if (published && published.includes(head)) continue;
    // 時刻で出し入れする項目は、date が出はじめる時刻(visibleFrom)なので書いた時刻とは比べない(上の説明)
    if (scheduledAt(m2.index) === date) continue;
    const gap = Math.abs(new Date(`${date}:00`) - new Date(`${real}:00`)) / 3600000;
    if (gap >= 1) drift.push(`${date}(実際 ${real}) ${title.slice(0, 20)}`);
  }
  check('日時が実際のコミット時刻と合っている', drift.length === 0,
    `${drift.length}件${drift.length ? `(例: ${drift[0]})` : ''}`);
} catch (e) {
  console.log(`--  コミット時刻との突き合わせは飛ばす(${e && e.message ? e.message.split('\n')[0] : e})`);
}

// ---- 書いてある順 ----
// 2026-12-07 r1207-012: 「書いてある順も日付の新しい順」は外した。表示は下の並べ替えで必ず日付順になり、
//   時刻で出す項目(visibleFrom・例 12/31 04:00)は書いた所と日付が必ず逆になるため、12/5 から元から落ちたままだった

// ---- 表示側で日付順に並べ替えているか ----
// ★ここがいちばん大事。別ファイルからの unshift があるので、
//   書いてある順に頼ると先頭が古い項目のままになる
for (const file of [
  path.join(root, 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'),
  path.join(root, 'monster-hero/game-system.compiled.js'),
]) {
  const rel = path.relative(root, file);
  const compact = fs.readFileSync(file, 'utf8').replace(/\s+/g, '');
  // 生成物では `(entry)=>` の括弧と外側の括弧が外れるので、どちらでも通る形で見る
  check(`${rel}: 一覧を日付の新しい順に並べ替えている`,
    /changelogSortKey=\(?entry\)?=>\(?typeofentry\?\.date==='string'\?entry\.date:''\)?/.test(compact)
    && /CHANGELOG_ENTRIES=[\s\S]{0,500}?\.sort\(\(a,b\)=>\(?changelogSortKey\(b\)>changelogSortKey\(a\)/.test(compact));
}

// ---- 差し込み元がまだ居ることを覚えておく ----
// この unshift を消すのは自由だが、消したつもりで残っていると原因が分からなくなるので
// 「あるならある」と分かる形で見張る
const step3 = fs.readFileSync(path.join(root, 'monster-hero/data/rhythm-step3-release.js'), 'utf8');
const hasUnshift = step3.includes('CHANGELOG.unshift(');
console.log(`--  参考: data/rhythm-step3-release.js の CHANGELOG.unshift は ${hasUnshift ? 'まだある' : 'もう無い'}`);

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
