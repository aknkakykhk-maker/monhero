#!/usr/bin/env node
// 公開物(GitHub Pages)から、Supabase の置き場にある曲を外す(2026-12-26・docs/spec/ASSET_STORAGE.md「Pages から外す」)。
//
//   node tools/ci/pages-songs.js plan <一覧.json>          外す曲の一覧を作る。検査から本番への通信を止める前に回す
//   node tools/ci/pages-songs.js apply <一覧.json> _site   一覧の曲を配信先から除く。照合(site-proof.js compare)の後に回す
//
// 【決めごと】
// ・入り切りは 13-asset-source.jsx の MH_ASSET_SOURCE.pages の1か所('all' = 全部残す / 'few' = 外す)。ゲームの側も同じ値を見る。
//   'all' に戻して公開すれば、全曲が戻る。'all' の間も問い合わせだけして、外すと何本・何MBかを公開の記録に出す
// ・外すのは、置き場に中身まで同じ曲がある、と1本ずつ確かめられた物だけ(HEAD の ETag = 曲の MD5・大きさも同じ)。確かめられない曲は残す
// ・問い合わせられなかった曲は残す。ただし、残すと公開物が LIMIT を超える時は、前の公開で外していた同じ中身の曲だけ、外したままにする
// ・効果音・声・ジングルと、MH_ASSET_SOURCE.stay の曲は外さない
// ・何があっても公開は止めない(うまくいかなければ、外さずに全部入れて注意を出す)。リポジトリの音源には触らない
'use strict';
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..'), GAME = 'monster-hero/', LIST = `${GAME}pages-songs.json`;
const LIMIT = 1100e6; // 縮める前の大きさ。1,120.5MB(2026-12-26)で公開できていて、1.07GiB(約1,150MB)の時に本番が 404 になった事がある(12/21)
const MB = (n) => `${(n / 1e6).toFixed(1)}MB`;

// 設定はゲームの側から読む(同じ値を2か所に書かない)
function config(src) {
  const at = src.indexOf('const MH_ASSET_SOURCE = Object.freeze({'), body = src.slice(at, src.indexOf('\n});', at));
  const str = (k) => (body.match(new RegExp(`\\n  ${k}: '([^']+)'`)) || [])[1], re = (src.match(/\{ re: \/(.+)\/, ext: 'mp3'/) || [])[1];
  const stay = (body.match(/\n  stay: Object\.freeze\(\[([\s\S]*?)\]\)/) || [])[1];
  const cfg = { pages: str('pages'), mode: str('mode'), base: str('base'), site: `https://${str('host')}/monhero/`, re: re && new RegExp(re), stay: stay && [...stay.matchAll(/'([^']+)'/g)].map((m) => m[1]) };
  if (!['all', 'few'].includes(cfg.pages) || !cfg.base || !cfg.re || !cfg.stay || !cfg.stay.length) throw Error('読み先の設定を読めません');
  return cfg;
}
const songsOf = (files, cfg) => Object.entries(files).filter(([p, f]) => cfg.re.test(p) && !cfg.stay.includes(p) && /^[0-9a-f]{12}$/.test(f.v)).map(([p, f]) => ({ path: p, v: f.v, size: f.size }));

// 1本の答え: 'same'(中身まで同じ)/ 'none'(無い・違う)/ 'unknown'(問い合わせられない)
async function ask(song, md5, cfg, { fetch: get = fetch, waits = [500, 2000], ms = 8000 } = {}) {
  for (let i = 0; ; i++) {
    try {
      const res = await get(`${cfg.base}${song.v}.mp3`, { method: 'HEAD', signal: AbortSignal.timeout(ms) });
      if (res.ok) return (res.headers.get('etag') || '').replace(/^W\/|"/g, '') === md5 && Number(res.headers.get('content-length')) === song.size ? 'same' : 'none';
      if (res.status === 400 || res.status === 404) return 'none'; // 置き場に無い物は 400 で返る
    } catch (e) { /* つながらない・返事が無い */ }
    if (i >= waits.length) return 'unknown';
    await new Promise((r) => setTimeout(r, waits[i]));
  }
}
async function each(list, n, fn) { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await fn(list[k]); } })); return out; }

// 外す曲を決める。answers は songs と同じ並び / before は前の公開で外していた曲({ 道筋: 印 })/ total は全部入れた時の大きさ
function decide(songs, answers, before, total, limit = LIMIT) {
  const off = songs.filter((s, i) => answers[i] === 'same'), unknown = songs.filter((s, i) => answers[i] === 'unknown');
  const sum = (l) => l.reduce((a, s) => a + s.size, 0), rest = total - sum(off);
  const again = rest > limit ? unknown.filter((s) => before[s.path] === s.v) : [];
  return { off: [...off, ...again], none: songs.filter((s, i) => answers[i] === 'none').map((s) => s.path), unknown: unknown.map((s) => s.path), again: again.map((s) => s.path), before: total, after: rest - sum(again) };
}
async function plan(out, opt = {}) {
  const root = opt.root || ROOT, cfg = opt.cfg || config(fs.readFileSync(path.join(root, GAME, 'src/parts/13-asset-source.jsx'), 'utf8'));
  const songs = songsOf(JSON.parse(fs.readFileSync(path.join(root, GAME, 'asset-manifest.json'), 'utf8')).files, cfg);
  const total = opt.total ?? require('../site-proof').listSite(root).reduce((a, f) => a + fs.statSync(path.join(root, f)).size, 0);
  const answers = await each(songs, 12, async (s) => { const b = fs.readFileSync(path.join(root, GAME, s.path));
    return createHash('sha256').update(b).digest('hex').slice(0, 12) !== s.v || b.length !== s.size ? 'none' : ask(s, createHash('md5').update(b).digest('hex'), cfg, opt); });
  let before = {};
  if (answers.includes('unknown')) try { const res = await (opt.fetch || fetch)(`${cfg.site}${LIST}?_=${Date.now()}`, { signal: AbortSignal.timeout(15000) }); if (res.ok) before = (await res.json()).off || {}; } catch (e) { /* 前の一覧が読めなければ、残す */ }
  const d = decide(songs, answers, before, total, opt.limit);
  fs.writeFileSync(out, JSON.stringify({ pages: cfg.pages, ...d }));
  return { pages: cfg.pages, ...d };
}
// 一覧の曲を配信先から除く。全部を確かめてから消し始める(途中で止まって半端に外れないように)
function apply(file, site, { root = ROOT } = {}) {
  const d = JSON.parse(fs.readFileSync(file, 'utf8')), cfg = config(fs.readFileSync(path.join(root, GAME, 'src/parts/13-asset-source.jsx'), 'utf8'));
  if (cfg.pages !== 'few' || d.pages !== 'few') return { removed: 0, bytes: 0 };
  const files = JSON.parse(fs.readFileSync(path.join(site, GAME, 'asset-manifest.json'), 'utf8')).files, ok = new Map(songsOf(files, cfg).map((s) => [s.path, s]));
  for (const s of d.off) { const m = ok.get(s.path); if (!m || m.v !== s.v || fs.statSync(path.join(site, GAME, s.path)).size !== s.size) throw Error(`一覧と配信先が合いません ${s.path}`); }
  fs.writeFileSync(path.join(site, LIST), JSON.stringify({ off: Object.fromEntries(d.off.map((s) => [s.path, s.v])) }));
  for (const s of d.off) fs.unlinkSync(path.join(site, GAME, s.path));
  return { removed: d.off.length, bytes: d.off.reduce((a, s) => a + s.size, 0) };
}
const note = (line, warn) => { console.log(warn ? `::warning title=公開物の曲::${line}` : line); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${warn ? '⚠ ' : ''}${line}\n`); };
async function main([task, file, site]) {
  if (task === 'plan' && file) {
    const d = await plan(path.resolve(file)), on = d.pages === 'few';
    note(`公開物の曲: ${on ? '外す' : '外せる(いまは外さない)'} ${d.off.length}本・${MB(d.before)} → ${MB(d.after)}`);
    if (d.none.length) note(`置き場に同じ中身が無い曲 ${d.none.length}本は残す: ${d.none.slice(0, 5).join('・')}`);
    if (d.unknown.length) note(`置き場へ問い合わせられなかった曲 ${d.unknown.length}本${d.again.length ? `のうち ${d.again.length}本は、入れると大きすぎるので、前の公開と同じく外したまま` : 'は残す'}`, true);
  } else if (task === 'apply' && file && site) {
    const r = apply(path.resolve(file), path.resolve(site)); note(r.removed ? `公開物から曲を ${r.removed}本・${MB(r.bytes)} 外しました` : '公開物の曲は全部残しました');
  } else throw Error('plan <一覧.json> / apply <一覧.json> <配信先>');
}
module.exports = { config, songsOf, ask, decide, plan, apply, LIST, LIMIT };
// 公開を止めない: 失敗は注意だけ出して 0 で終わる(一覧が無ければ、次の apply も何も外さない)
if (require.main === module) main(process.argv.slice(2)).catch((e) => { note(`曲を外す用意ができませんでした。全部残します(${String(e.message || e).slice(0, 200)})`, true); });
