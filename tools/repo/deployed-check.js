#!/usr/bin/env node
// 本番に出ている版が、main の版と同じか・中身と印が合っているかを確かめる(2026-12-09 r1209-005 ②)。
//
//   node tools/repo/deployed-check.js              本番 https://aknkakykhk-maker.github.io/monhero/ を見る
//   node tools/repo/deployed-check.js --wait 15    合うまで最大15分、30秒おきに見直す(公開の直後用)
//   node tools/repo/deployed-check.js --ref <ref>  比べる相手(既定 origin/main。先に git fetch origin main)
//
// 見るもの:
//   ① 本番の index.html の GAME_BUILD(本体JSのキャッシュキー)・版の日時が、main に記録された印と同じ
//   ② 本番の version.json が main と同じ
//   ③ 本番の game-system.compiled.js の中身のハッシュが、本番の GAME_BUILD と同じ(印と中身がずれていない)
//   ④ 本番の tailwind.css の中身のハッシュが、本番の index.html の ?v= と同じ
// ①②が違うとき(2026-12-24 #10728): 検査の途中でほかの PR が公開されると、手元の origin/main が古いだけで赤になっていた。
//   いまの main を取り直し、「本番がどの main の版か」を版の日時で探して、その版を組み立て直して①②を照らし直す。
//   赤のまま … どの main の版とも合わない / 合う版が main の履歴に無い / 新しい main が入って30分以上たつのに本番が前の版 / ③④が違う
//   緑      … 本番が、手元の origin/main より新しい main の版(版も中身も合う)/ 新しい main が入って30分以内で、いま公開している最中
//   --wait を付けたとき(公開の見届け)は、比べる相手の版か、それを含む新しい版が本番に出るまで緑にしない
//   --site <URL>   本番の代わりに見る場所(見張りの検査 deployed-rule-check.js と、わざと食い違わせる試しに使う)
// 生成物を main に記録しなくなっても「記録した印」と「配った中身」が同じことを、公開のあとに外から確かめられる。
// 読むだけで、何も書かない。
'use strict';
const crypto = require('crypto');
const path = require('path');
const { execFileSync } = require('child_process');
const clock = require('../site-time');
const args = process.argv.slice(2);
const val = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const SITE = val('--site', 'https://aknkakykhk-maker.github.io/monhero/monster-hero/');
const REF = val('--ref', 'origin/main');
const WAIT_MIN = Number(val('--wait', '0')) || 0;

const show = (file, ref = REF) => {
  const data = require('../site-revision').revision(ref).get(file);
  if (!data) throw Error('基点に見つかりません '+file);
  return data.toString();
};
const get = async (name) => {
  const r = await fetch(`${SITE}${name}${name.includes('?') ? '&' : '?'}_=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`${name} を取れない(${r.status})`);
  return Buffer.from(await r.arrayBuffer());
};
const sha12 = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);
const pick = (html, re) => (re.exec(html) || [])[1] || '';
const GAME_BUILD = /var GAME_BUILD = '([^']*)';/;
const BUILD_DATE = /window\.__mhBuildDate = '([^']*)';/;
const TW = /tailwind\.css\?v=([0-9a-z]+)/;

// ---- ①②が違うとき、本番がどの main の版かを確かめる ----
const LIMIT_MIN = 30; // 公開がこれより遅れたら赤(live-age.js と同じ)
const ROOT = path.resolve(__dirname, '..', '..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: 'pipe', maxBuffer: 64 << 20 }).trim();
const isIn = (older, newer) => { try { git('merge-base', '--is-ancestor', older, newer); return true; } catch { return false; } };
// 判定だけ(通信も git も使わない)。found: 本番と①②が合った main のコミット / includesRef: それが比べる相手を含むか / newest: いまの main と同じ版か
function decide({ found, includesRef, newest, minutes, waiting }) {
  if (!found) return { ok: false, text: '本番は、main のどの版とも合わない。すぐ窓口へ(公開の流れの不具合か、main に無い版が出ている)' };
  if (waiting && !includesRef) return { ok: false, text: '本番がまだ前の版。公開(Actions の Build and deploy Pages)が終わっていないか、落ちている' };
  if (newest) return { ok: true, text: '本番は、手元の origin/main より新しい、いまの main の版。中身と印も合っている' };
  if (minutes < LIMIT_MIN) return { ok: true, text: `本番は main の版で、中身と印も合っている。その後に入った main を公開している最中(入ってから${minutes}分)` };
  return { ok: false, text: `新しい main が入ってから${minutes}分たつのに、本番が前の版のまま。公開(Actions の Build and deploy Pages)が落ちていないかを見る` };
}
// 版の日時が本番と同じ main のコミット。道具だけの変更は日時を引き継ぐので、その日時の区間の始まりと終わりの2つを見る
function commitsAt(tip, date) {
  const changes = git('log', '--first-parent', '-300', '--format=%H %ct', tip, '--', ...clock.inputs).split('\n').map((l) => l.split(' '));
  const out = [];
  changes.forEach(([sha, ct], i) => {
    if (clock.asJst(Number(ct)) !== date) return;
    const last = i === 0 ? tip : git('rev-list', '-1', '--first-parent', `${changes[i - 1][0]}^`);
    for (const c of [last, sha]) if (!out.includes(c)) out.push(c);
  });
  return out;
}
function whichMain(live) {
  // origin/main は動かさない(ほかの検査が同時に比べる元として使っている)
  git('-c', 'gc.auto=0', 'fetch', '-q', '--no-tags', 'origin', '+refs/heads/main:refs/mh/deployed-main');
  const tip = clock.commit('refs/mh/deployed-main');
  const found = commitsAt(tip, live.date).slice(0, 4).find((sha) => {
    const html = show('monster-hero/index.html', sha);
    return pick(html, GAME_BUILD) === live.build && pick(html, BUILD_DATE) === live.date && show('monster-hero/version.json', sha).trim() === live.version;
  });
  const changed = clock.at(tip);
  return decide({
    found, includesRef: !!found && isIn(clock.commit(REF), found),
    newest: live.date === clock.asJst(changed), minutes: Math.max(0, Math.floor((Date.now() / 1000 - changed) / 60)), waiting: WAIT_MIN > 0,
  });
}

async function once() {
  const mainHtml = show('monster-hero/index.html');
  const mainVersion = show('monster-hero/version.json').trim();
  const html = (await get('index.html')).toString('utf8');
  const version = (await get('version.json')).toString('utf8').trim();
  const rows = [];
  const add = (label, live, want) => rows.push({ label, live, want, ok: live === want });
  add('① GAME_BUILD(本番 / main)', pick(html, GAME_BUILD), pick(mainHtml, GAME_BUILD));
  add('① 版の日時(本番 / main)', pick(html, BUILD_DATE), pick(mainHtml, BUILD_DATE));
  add('② version.json(本番 / main)', version, mainVersion);
  const js = await get(`game-system.compiled.js?v=${pick(html, GAME_BUILD)}`);
  add('③ 本体JSの中身 / 本番の GAME_BUILD', sha12(js), pick(html, GAME_BUILD));
  const css = await get(`tailwind.css?v=${pick(html, TW)}`);
  add('④ tailwind.css の中身 / 本番の ?v=', sha12(css), pick(html, TW));
  rows.live = { build: pick(html, GAME_BUILD), date: pick(html, BUILD_DATE), version };
  return rows;
}

module.exports = { decide, commitsAt, LIMIT_MIN };
if (require.main === module) (async () => {
  const until = Date.now() + WAIT_MIN * 60000;
  // 公開が切り替わる瞬間に読むと、前の index.html と新しい本体が混ざる。--wait が無くても2回だけ読み直し、3回とも違うときに赤にする
  for (let left = 2; ; left--) {
    let rows;
    try { rows = await once(); } catch (e) { rows = [{ label: '本番を読めない', live: String(e.message || e), want: '', ok: false }]; }
    const bad = rows.filter((r) => !r.ok);
    if (!bad.length) {
      console.log(`OK: 本番は ${REF} と同じ版で、中身と印も合っている(GAME_BUILD ${rows[0].live}・${rows[1].live})`);
      return;
    }
    let why = '';
    if (rows.live && bad.every((r) => /^[①②]/.test(r.label))) {
      let v;
      try { v = whichMain(rows.live); } catch (e) { v = { ok: false, text: `本番がどの main の版か確かめられなかった: ${String(e.message || e).split('\n')[0]}` }; }
      if (v.ok) { console.log(`OK: ${v.text}(本番 ${rows.live.date} / 手元の ${REF} ${rows[1].want})`); return; }
      why = v.text;
    }
    if (Date.now() >= until && (left <= 0 || /前の版/.test(why))) {
      for (const r of bad) console.log(`NG: ${r.label}: ${r.live} / ${r.want}`);
      // ③④が違うなら、配った中身と印がずれている。①②だけなら why に、どう違うかが入っている
      console.log(`→ ${why ? `${why}${/前の版/.test(why) ? '。--wait 15 で待つか Actions を見る' : ''}` : rows.live ? '配った中身と印が合っていない。すぐ窓口へ(公開の流れの不具合)' : '本番を読めていない。少し待ってからもう一度'}`);
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, WAIT_MIN ? 30000 : 15000));
  }
})();
