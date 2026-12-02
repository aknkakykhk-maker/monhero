#!/usr/bin/env node
// 事件簿の目隠し読み: 序章〜1回目の推理(Q7a)の直前までを「犯人を知らない読者」として分析の API に読ませ、
// 誰を何%疑ったかを集計して短く出す(社長 2026-12-01「きゅうこが怪しくないように」の物差し)。
//
//   node tools/novel/xmas-novel-blind-read.js --text-only [--out <ディレクトリ>]
//       … 送る本文(blind.txt)と問い(prompt.txt)だけを作る。API は使わない
//   node tools/novel/xmas-novel-blind-read.js --runs 3 --out <ディレクトリ>   (ANALYSIS_GATEWAY_TOKEN=proxy)
//       … 同じ本文を N 回(3まで)並べて送り、run-1.json… と summary.txt を書く。1回およそ 0.5 ドル
//   node tools/novel/xmas-novel-blind-read.js --text <あらすじ.txt> --runs 2 --out <ディレクトリ>
//       … 台本の代わりに、設計の仮組み(あらすじ)を読ませる
//   [--max-tokens 16000] [--effort medium] … 出力の上限(考える分を含む)と考える深さ。2026-12-02 午後から high では本文が途中で切れるか窓口の150秒に間に合わなくなったので medium にした(それより前の数字は high)
//   node tools/novel/xmas-novel-blind-read.js --summarize <ディレクトリ>
//       … 書いてある run-*.json から集計だけやり直す
//
// 本文の作り方(窓口が手で測ったときと同じ): xmas-novel-route-trace.js の通し読み(あつ派)を Q7a の手前まで取り、
//   番号に -X- / -Y- / 頭の X / END / OUT-G / -x1〜 / -near を含む行(強制バッド・まちがえた返し)を除き、
//   選択は問いの文だけ残して「→ 答え」を消し、「話し手: 台詞」の平文にする(表情の括弧も消す)。
// 目標(2026-12-01): きゅうこが上位3位の外・確信度15%以下 / 1位は別の人で30%以上。
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const argOf = (n, d = null) => { const i = args.indexOf(n); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(os.tmpdir(), 'xmas-blind-read')));
const SIDE = argOf('--side', 'atsu');
const STOP = argOf('--stop', 'Q7a');

// 登場人物パネルの12人(名前の揺れはここで1つにまとめる)
const CAST = ['あつ', 'みゅあ', 'きき', 'ももすけ', 'ドラ', 'きゅうこ', 'ソラシド', 'えるびん', 'イチーカ', 'もちまる', '黒羽', '白瀬'];
const normName = (s) => {
  const t = String(s || '');
  const hit = CAST.find((c) => t.includes(c));
  if (hit) return hit;
  if (/ワトソン/.test(t)) return 'ソラシド';
  if (/カノン/.test(t)) return 'カノン';
  return t.trim() || '?';
};

const SYSTEM = 'あなたはミステリー小説の読者です。作者も答えも知りません。本文に書かれたことだけから推理してください。外の知識や「この手の話の定石」で決めず、本文の根拠で判断してください。';
const QUESTION = `ここまでが、物語の「1回目の推理」(黒いサンタの正体は誰？)の直前までの本文です。読者として答えてください。

1. 犯人(黒いサンタ)だと思う人の上位5人と、それぞれの確信度(%・合計100になるように、ほかの人の分は「その他」に)と、根拠(本文のどこか)
2. 1位の人を疑い始めた時期(本文の何割あたりか)と、確信した決め手
3. 作者が「強く指しすぎ」「露骨すぎ」と感じた箇所(誰に向いていたか)
4. 怪しく見えたが「無実らしい」と思った人と、そう思った理由(仕組まれた・ほかに理由がある など)

最後に、必ず次の形の JSON を \`\`\`json のコードブロックで1つだけ付けてください(名前は本文の表記で)。
{"ranking":[{"name":"...","pct":0,"why":"..."}],"first_suspect_at":"本文の何割","clincher":"...","too_obvious":[{"about":"...","where":"..."}],"looked_guilty_but_innocent":[{"name":"...","why":"..."}]}`;

// 通し読みから本文を作る
const buildText = () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'xmas-blind-trace-'));
  const r = spawnSync(process.execPath, [path.join(__dirname, 'xmas-novel-route-trace.js'), '--out', tmp], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`通し読みが作れない: ${r.stderr || r.stdout}`);
  const md = fs.readFileSync(path.join(tmp, SIDE === 'atsu' ? 'route-atsu.md' : 'route-sorashido.md'), 'utf8');
  fs.rmSync(tmp, { recursive: true, force: true });
  const out = [];
  let lastChoice = null;
  const seen = new Set(); // 強制バッドから選択の直前へ戻った所で、同じ行が2回出るのを1回にする
  for (const line of md.split('\n')) {
    if (!line.startsWith('| ') || line.startsWith('| 番号') || line.startsWith('| ---')) continue;
    const cells = line.slice(2, -2).split(' | ');
    if (cells.length < 4) continue;
    const id = cells[0].replace(/\[.*\]$/, '').trim();
    if (id === STOP) break;
    if (/-[XY]-|^X|END|OUT-G|-x\d|-near/.test(id)) continue; // 強制バッド(1-X-・2-Y-・X1-・XB-)・結末・まちがえた返し
    const who = cells[2].trim();
    if (who !== '**選択**') { if (seen.has(id)) continue; seen.add(id); }
    let text = cells.slice(3).join(' | ').trim();
    const pre = args.includes('--ids') ? `[${id}] ` : '';
    if (who === '**選択**') {
      text = text.replace(/ → [^→]*$/, '').trim();
      if (text === lastChoice) continue;
      lastChoice = text;
      out.push(`${pre}(選択) ${text}`);
      continue;
    }
    lastChoice = null;
    if (!text) continue;
    if (who === '帯' || !who) out.push(pre + text);
    else out.push(`${pre}${who.replace(/[(（][^)）]*[)）]$/, '')}: ${text}`);
  }
  return out.join('\n');
};

const parseJson = (text) => {
  const m = String(text || '').match(/```json\s*([\s\S]*?)```/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
};

const summarize = (dir) => {
  const files = fs.readdirSync(dir).filter((f) => /^run-\d+\.json$/.test(f)).sort();
  const all = files.map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const runs = all.filter((r) => r && r.parsed);
  if (!runs.length) return '集計できる結果がありません';
  const sum = {};
  const lines = [];
  runs.forEach((r, i) => {
    const rk = (r.parsed.ranking || []).map((x) => ({ name: normName(x.name), pct: Number(x.pct) || 0 }));
    rk.forEach((x) => { sum[x.name] = (sum[x.name] || 0) + x.pct; });
    const kyuRank = rk.findIndex((x) => x.name === 'きゅうこ');
    lines.push(`  ${i + 1}回目: ${rk.map((x) => `${x.name}${x.pct}`).join(' / ')}  (きゅうこ ${kyuRank < 0 ? '圏外' : `${kyuRank + 1}位`}・疑い始め ${r.parsed.first_suspect_at || '?'})`);
  });
  const avg = Object.entries(sum).map(([n, v]) => [n, Math.round(v / runs.length)]).sort((a, b) => b[1] - a[1]);
  const kyu = avg.find(([n]) => n === 'きゅうこ');
  const kyuPos = avg.findIndex(([n]) => n === 'きゅうこ');
  const top = avg[0];
  const okKyu = (!kyu || (kyuPos >= 3 && kyu[1] <= 15));
  const okTop = top && top[0] !== 'きゅうこ' && top[1] >= 30;
  const head = [
    `目隠し読み ${runs.length}回(${SIDE === 'atsu' ? 'あつ派' : 'ソラシド派'}・${STOP} の手前まで)`,
    `  平均: ${avg.slice(0, 6).map(([n, v]) => `${n}${v}%`).join(' / ')}`,
    ...lines,
    `  目標: きゅうこ 上位3位の外・15%以下 → ${okKyu ? '届いた' : `まだ(${kyuPos + 1}位・${kyu ? kyu[1] : 0}%)`} / 1位が別の人で30%以上 → ${okTop ? '届いた' : `まだ(${top ? `${top[0]}${top[1]}%` : '-'})`}`,
  ];
  const obvious = runs.flatMap((r) => (r.parsed.too_obvious || []).map((x) => `${normName(x.about)}: ${String(x.where || '').slice(0, 60)}`));
  const innocent = runs.flatMap((r) => (r.parsed.looked_guilty_but_innocent || []).map((x) => normName(x.name)));
  const cnt = innocent.reduce((m, n) => ({ ...m, [n]: (m[n] || 0) + 1 }), {});
  head.push(`  無実と見抜かれた: ${Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n}×${c}`).join(' / ') || 'なし'}`);
  head.push('  露骨と言われた所:');
  obvious.slice(0, 12).forEach((o) => head.push(`    - ${o}`));
  const usd = all.reduce((s, r) => s + (Number(r.usd) || 0), 0);
  head.push(`  API の額: $${usd.toFixed(2)}`);
  return head.join('\n');
};

const main = async () => {
  if (args.includes('--summarize')) { const d = path.resolve(argOf('--summarize')); const s = summarize(d); fs.writeFileSync(path.join(d, 'summary.txt'), `${s}\n`); console.log(s); return 0; }
  fs.mkdirSync(OUT, { recursive: true });
  const text = argOf('--text') ? fs.readFileSync(path.resolve(argOf('--text')), 'utf8') : buildText(); // --text <ファイル>: 設計のあらすじ(仮組み)を読ませる
  const prompt = `${text}\n\n――――――――――\n${QUESTION}`;
  fs.writeFileSync(path.join(OUT, 'blind.txt'), text);
  fs.writeFileSync(path.join(OUT, 'prompt.txt'), prompt);
  console.log(`本文: ${text.split('\n').length}行・${text.length}字 → ${OUT}`);
  if (args.includes('--text-only')) return 0;
  const N = Math.min(3, Math.max(1, Number(argOf('--runs', '3')) || 3));
  const gw = require(path.join(ROOT, 'tools/analysis/gateway-client.js'));
  if (gw.ensureProxyEnv()) return 0;
  const request = { system: SYSTEM, messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }], max_tokens: Number(argOf('--max-tokens', '16000')) || 16000, effort: argOf('--effort', 'medium') }; // 10000 だと考える分で使い切り、本文が途中で切れた(2026-12-02)
  const est = await gw.estimate(request);
  console.log(`見積り(多め・1回): ${JSON.stringify(est)}`);
  const results = await Promise.all(Array.from({ length: N }, (_, i) => gw.send({ action: 'message', kind: 'balance', label: `xmas-blind-read-${i + 1}`, request })
    .then((r) => ({ i, r }), (e) => ({ i, err: e.message }))));
  for (const { i, r, err } of results) {
    const ok = r && r.status === 200 && r.json && r.json.ok;
    const rec = ok ? { usd: r.json.usd, text: r.json.text, parsed: parseJson(r.json.text) } : { error: err || `${r && r.status} ${JSON.stringify(r && r.json).slice(0, 300)}` };
    fs.writeFileSync(path.join(OUT, `run-${i + 1}.json`), JSON.stringify(rec, null, 1));
    if (!ok) console.log(`${i + 1}回目: 失敗 ${rec.error}`);
    else if (!rec.parsed) console.log(`${i + 1}回目: JSON が読めない(run-${i + 1}.json の text を見る)`);
  }
  const s = summarize(OUT);
  fs.writeFileSync(path.join(OUT, 'summary.txt'), `${s}\n`);
  console.log(s);
  return 0;
};

if (require.main === module) main().then((c) => process.exit(c), (e) => { console.error(e.message); process.exit(1); });
module.exports = { buildText, summarize, normName };
