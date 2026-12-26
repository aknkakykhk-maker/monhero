// 公開物から曲を外す道具(tools/ci/pages-songs.js)が、確かめられた曲だけを外すか(2026-12-26)。通信はしない(偽の置き場)。
//   node tools/repo/pages-songs-check.js
//   ① 設定をゲームの側から読める・外さない曲(stay)が全部ある・合計が大きすぎない・最初に鳴る曲が入っている
//   ② 中身まで同じ曲だけ外す。無い・大きさ違い・中身違い・つながらない は残す。効果音・声・ジングル・stay には問い合わせもしない
//   ③ 問い合わせられない時: 残すと大きすぎる時だけ、前の公開で外していた同じ中身の曲を外したままにする
//   ④ 'all' では外さない。一覧と配信先が合わない時は、1本も消さない
//   ⑤ 命令として回した時は、失敗しても 0 で終わる(公開を止めない)
//   ⑥ 公開の手順での順番(通信を止める前に一覧・照合の後に除く)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { createHash } = require('crypto'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), T = require('../ci/pages-songs.js');
let ng = 0; const check = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!ok) ng++; };
const hash = (a, b) => createHash(a).update(b).digest('hex');
const PART = 'monster-hero/src/parts/13-asset-source.jsx', src = fs.readFileSync(path.join(ROOT, PART), 'utf8');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-songs-'));
(async () => {
  // ①
  const cfg = T.config(src), size = (p) => { try { return fs.statSync(path.join(ROOT, 'monster-hero', p)).size; } catch (e) { return NaN; } };
  const total = cfg.stay.reduce((a, p) => a + size(p), 0);
  check('① 外さない曲が全部あり、合計は 16MB まで', cfg.stay.length > 5 && cfg.stay.every((p) => cfg.re.test(p)) && total < 16e6, `${cfg.stay.length}本・${(total / 1e6).toFixed(1)}MB`);
  const bgm = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'), 'utf8'), def = (bgm.match(/const DEFAULT_BGM_ARRANGEMENT = [^\n]*/) || [''])[0];
  const srcOf = (id) => (bgm.match(new RegExp(`id:'${id}'[^}]*?src:'([^']+)'`)) || [])[1], light = (id) => (bgm.match(new RegExp(`BGM_TITLE_LIGHT = [^\\n]*${id}: \\{[^}]*src:'([^']+)'`)) || [])[1] || srcOf(id);
  const first = ['title', 'home'].map((k) => (def.match(new RegExp(`\\b${k}:'([^']+)'`)) || [])[1]);
  check('① はじめから決まっている、タイトルとHOMEの曲が入っている', cfg.stay.includes(light(first[0])) && cfg.stay.includes(srcOf(first[1])), `${light(first[0])}・${srcOf(first[1])}`);

  // 小さい公開物を作る
  const make = (name, pages) => {
    const root = path.join(TMP, name), files = {}; fs.mkdirSync(path.join(root, 'monster-hero/audio'), { recursive: true }); fs.mkdirSync(path.join(root, path.dirname(PART)), { recursive: true });
    fs.writeFileSync(path.join(root, PART), src.replace(/\n  pages: '[a-z]+'/, `\n  pages: '${pages}'`).replace(/\n  stay: Object\.freeze\(\[[\s\S]*?\]\)/, "\n  stay: Object.freeze(['audio/bgm-stay.mp3'])"));
    for (const n of ['bgm-same', 'bgm-none', 'bgm-size', 'bgm-other', 'bgm-down', 'bgm-down2', 'environment-same', 'bgm-stay', 'se-same', 'voice-same', 'jingle-same']) { const b = Buffer.from(`${n}`.repeat(50)); fs.writeFileSync(path.join(root, `monster-hero/audio/${n}.mp3`), b); files[`audio/${n}.mp3`] = { v: hash('sha256', b).slice(0, 12), size: b.length, pack: 'beat' }; }
    fs.writeFileSync(path.join(root, 'monster-hero/asset-manifest.json'), JSON.stringify({ files })); return { root, files };
  };
  const world = (files, before = null) => { const asked = []; const byKey = Object.fromEntries(Object.entries(files).map(([p, f]) => [f.v, p]));
    return { asked, waits: [1], ms: 200, fetch: async (url, init = {}) => {
      if (/pages-songs\.json/.test(url)) { if (!before) throw Error('net'); return { ok: true, json: async () => ({ off: before }) }; }
      const k = url.match(/([0-9a-f]{12})\.mp3$/)[1], p = byKey[k], b = Buffer.from(path.basename(p, '.mp3').repeat(50)); asked.push([init.method, p]);
      if (/down/.test(p)) throw Error('net'); if (/none/.test(p)) return { ok: false, status: 400, headers: new Headers() };
      return { ok: true, status: 200, headers: new Headers({ etag: `"${/other/.test(p) ? hash('md5', 'x') : hash('md5', b)}"`, 'content-length': String(b.length + (/size/.test(p) ? 1 : 0)) }) };
    } }; };
  const list = path.join(TMP, 'list.json'), names = (l) => l.map((s) => path.basename(s.path || s, '.mp3')).sort().join('・');

  // ②
  const a = make('few', 'few'), w = world(a.files), d = await T.plan(list, { root: a.root, total: 1000, limit: 1e9, ...w });
  check('② 中身まで同じ曲と環境音だけを外す', names(d.off) === 'bgm-same・environment-same', names(d.off));
  check('② 無い・大きさ違い・中身違いは残す', names(d.none) === 'bgm-none・bgm-other・bgm-size', names(d.none));
  check('② つながらない曲は、もう一度聞いてから残す', names(d.unknown) === 'bgm-down・bgm-down2' && d.again.length === 0 && w.asked.filter(([, p]) => /down\./.test(p)).length === 2, names(d.unknown));
  check('② 効果音・声・ジングル・残す曲には聞かない。中身は取り寄せない(HEAD)', w.asked.every(([m, p]) => m === 'HEAD' && /^audio\/(bgm|environment)-/.test(p) && !/stay/.test(p)));
  const site = path.join(TMP, 'site'); fs.cpSync(a.root, site, { recursive: true }); const r = T.apply(list, site, { root: a.root });
  const left = fs.readdirSync(path.join(site, 'monster-hero/audio')), off = JSON.parse(fs.readFileSync(path.join(site, T.LIST), 'utf8')).off;
  check('② 配信先から除き、外した一覧を置く', r.removed === 2 && !left.includes('bgm-same.mp3') && left.length === 9 && Object.keys(off).length === 2 && off['audio/bgm-same.mp3'] === a.files['audio/bgm-same.mp3'].v);
  check('② 元の音源と、配信する一覧(asset-manifest.json)は変えない', fs.readdirSync(path.join(a.root, 'monster-hero/audio')).length === 11 && fs.readFileSync(path.join(site, 'monster-hero/asset-manifest.json')).equals(fs.readFileSync(path.join(a.root, 'monster-hero/asset-manifest.json'))));

  // ③
  const prev = { 'audio/bgm-down.mp3': a.files['audio/bgm-down.mp3'].v, 'audio/bgm-down2.mp3': '000000000000', 'audio/bgm-none.mp3': a.files['audio/bgm-none.mp3'].v };
  const big = await T.plan(list, { root: a.root, total: 1e9, limit: 1000, ...world(a.files, prev) });
  check('③ 大きすぎる時は、前の公開で外していた同じ中身の曲だけ外したまま', names(big.again) === 'bgm-down' && names(big.off) === 'bgm-down・bgm-same・environment-same', names(big.off));
  check('③ 大きさに余りがあれば、問い合わせられない曲は残す', (await T.plan(list, { root: a.root, total: 1000, limit: 1e9, ...world(a.files, prev) })).again.length === 0);
  check('③ 前の一覧も読めなければ、残す', (await T.plan(list, { root: a.root, total: 1e9, limit: 1000, ...world(a.files) })).again.length === 0);

  // ④
  const b = make('all', 'all'), dry = await T.plan(list, { root: b.root, total: 1000, limit: 1e9, ...world(b.files) }); const site2 = path.join(TMP, 'site2'); fs.cpSync(b.root, site2, { recursive: true });
  check("④ 'all' では、外せる数だけ数えて、1本も外さない", dry.off.length === 2 && T.apply(list, site2, { root: b.root }).removed === 0 && fs.readdirSync(path.join(site2, 'monster-hero/audio')).length === 11 && !fs.existsSync(path.join(site2, T.LIST)));
  await T.plan(list, { root: a.root, total: 1000, limit: 1e9, ...world(a.files) }); const site3 = path.join(TMP, 'site3'); fs.cpSync(a.root, site3, { recursive: true }); fs.appendFileSync(path.join(site3, 'monster-hero/audio/environment-same.mp3'), 'x');
  let threw = false; try { T.apply(list, site3, { root: a.root }); } catch (e) { threw = true; }
  check('④ 一覧と配信先が合わない時は、1本も消さない', threw && fs.readdirSync(path.join(site3, 'monster-hero/audio')).length === 11 && !fs.existsSync(path.join(site3, T.LIST)));

  // ⑤
  const cli = (...x) => spawnSync(process.execPath, [path.join(__dirname, '../ci/pages-songs.js'), ...x], { encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: '' } });
  const bad = cli('apply', path.join(TMP, 'nai.json'), site3); check('⑤ 一覧が無くても 0 で終わり、注意を出し、何も消さない', bad.status === 0 && /::warning/.test(bad.stdout) && fs.readdirSync(path.join(site3, 'monster-hero/audio')).length === 11, bad.stdout.trim().slice(0, 90));

  // ⑥
  const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/compiled-check.yml'), 'utf8'), job = yml.slice(yml.indexOf('\n  build:'), yml.indexOf('\n  wide-checks-shard:'));
  const at = ['site-release.js build', 'pages-songs.js plan', 'block-production.sh', 'site-proof.js stage _site', 'site-proof.js compare', 'pages-songs.js apply', 'upload-pages-artifact'].map((x) => job.indexOf(x));
  check('⑥ 公開の手順: 組み立て → 一覧 → 通信を止める → 写す → 照合 → 除く → 送る', at.every((x, i) => x > 0 && (!i || x > at[i - 1])), at.join(' < '));
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(ng ? `\nNG ${ng}件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
