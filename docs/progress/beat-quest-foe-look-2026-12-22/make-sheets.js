// 仕分け表の画像を作り直す: node docs/progress/beat-quest-foe-look-2026-12-22/make-sheets.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { ch, foes } = require('./load.js'), X = require('./data.js');
const R = path.resolve(__dirname, '../../..'), G = R + '/monster-hero/';
// 絵の場所: 定数 → ファイル
const con = {}; const imgs = fs.readdirSync(G + 'data/images').map((f) => fs.readFileSync(G + 'data/images/' + f, 'utf8')).join('\n');
for (const m of imgs.matchAll(/const (\w+) = ['"](images\/[^'"?]+)/g)) con[m[1]] = m[2];
const mon = {};
for (const m of fs.readFileSync(G + 'data/ally-monsters.js', 'utf8').matchAll(/id:\s*'(\w+)',\s*name:\s*"([^"]+)"[^\n]*?imgUrl:\s*(\w+)/g)) mon[m[1]] = [m[2], con[m[3]]];
for (const m of fs.readFileSync(G + 'src/parts/39-beat-quest-turn.jsx', 'utf8').matchAll(/id: '(\w+)', name: '([^']+)', imgUrl: [^\n]*?'(images\/[^']+)'/g)) mon[m[1]] = [m[2], m[3]];
// コラボの2体は別の書き方なので直に足す
mon.Kuromy = ['クロミー', 'images/monsters/kuromy.png']; mon.Melody = ['メロディー', 'images/monsters/melody.png'];
const at = {}; let b = 0; for (let c = 1; c <= 12; c++) { for (const e of ch[c].episodes) at[b + e.no] = { c, e }; b += ch[c].episodes.length; }
// 表の行が台本に本当にあるか
for (const [n, k, i, a] of X.LINES) { const l = at[n].e[k][i]; if (!((l.t || '') + (l.fxText || '')).includes(a)) throw new Error(`台本に無い: ${n} ${k} ${i} ${a}`); }
const miss = new Set();
const pic = (id, s) => { const m = mon[id]; if (!m || !m[1] || !fs.existsSync(G + m[1])) { miss.add(id); return ''; } return `<img src="file://${G}${m[1]}" style="width:${s}px;height:${s}px">`; };
const nm = (id) => (mon[id] || [id])[0];
const COL = { 済: '#5b6472', A: '#1f7a4d', B: '#b45309', C: '#b91c1c' };
const tag = (k) => `<b class="tag" style="background:${COL[k]}">${k}</b>`;
const note = (n) => { const f = foes[n], id = f.look || f.sp; const k = X.kindOf(n);
  if (k === '済') return '専用の絵がある'; if (X.SWAP[n]) return `絵を${nm(X.SWAP[n][0])}に`; if (X.RENAME[n]) return `→ ${X.RENAME[n]}`;
  if (X.LINEONLY[n]) return '台本の言葉だけ直す'; if (X.NEW[n]) return '新しく描く'; return nm(id) + (f.name === nm(id) ? '本人' : ''); };
const cell = (n) => { const f = foes[n], k = X.kindOf(n); return `<div class="cell"><div class="p">${pic(f.look || f.sp, X.SWAP[n] ? 66 : 84)}${X.SWAP[n] ? `<i>→</i>${pic(X.SWAP[n][0], 66)}` : ''}</div><div class="n">${tag(k)}<small>${n}話</small></div><div class="t">${f.name}</div><div class="s">${note(n)}</div></div>`; };
const CSS = `*{box-sizing:border-box}body{margin:0;width:390px;background:#f4f1ea;color:#1d2430;font-family:"IPAPGothic";padding:14px 12px}h1{font-size:21px;margin:0 0 6px}h2{font-size:18px;margin:16px 0 8px}p{font-size:14px;line-height:1.55;margin:0 0 8px}.g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cell{background:#fff;border-radius:8px;padding:8px}.p{height:86px;display:flex;align-items:center;justify-content:center;gap:4px}.p i{font-style:normal;font-size:17px}img{object-fit:contain}.tag{color:#fff;border-radius:4px;padding:1px 7px;font-size:13px;margin-right:6px}.n small{font-size:13px;color:#5b6472}.t{font-size:15px;font-weight:bold;line-height:1.3;margin-top:4px}.s{font-size:13px;color:#4a5361;line-height:1.35;margin-top:2px}table{width:100%;border-collapse:collapse;font-size:14px}td{padding:7px 4px;border-bottom:1px solid #d8d2c4;vertical-align:top;line-height:1.45}td.c{font-size:22px;font-weight:bold;text-align:right;white-space:nowrap}`;
const all = Object.keys(foes).map(Number), cnt = (k) => all.filter((n) => X.kindOf(n) === k).length;
const keys = (o) => Object.keys(o).map(Number);
const PART = { map: '地図', boss: '戦いの前', end: '戦いのあと' };
const swapPage = (a, z) => `<h1>B 絵を別のモンスターに替える ${keys(X.SWAP).length}体(${a ? 2 : 1}/2)</h1><p>名前と台本は変わりません。左が今、右が案(染める前の絵)。</p><div class="g">${keys(X.SWAP).slice(a, z).map((n) => cell(n).replace(/<\/div><\/div>$/, `<br>${X.SWAP[n][1]}</div></div>`)).join('')}</div>`;
const pages = {
  '00-matome': `<h1>物語の敵120体の仕分け(案)</h1><table>
<tr><td>${tag('済')}</td><td>専用の絵がもうある。直さない</td><td class="c">${cnt('済')}体</td></tr>
<tr><td>${tag('A')}</td><td>名前と元のモンスターが合う。色・大きさ・小物で少し変える</td><td class="c">${cnt('A')}体</td></tr>
<tr><td>${tag('B')}</td><td>名前と絵がちがう。絵を替えるか、名前か台本を寄せる</td><td class="c">${cnt('B')}体</td></tr>
<tr><td>${tag('C')}</td><td>新しく描く(絵は2枚)</td><td class="c">${cnt('C')}体</td></tr>
<tr><td></td><td>変わる台本の行</td><td class="c">${X.LINES.length}行</td></tr></table>
<h2>大ヤドカリは、もうヤドカリの絵です</h2><div class="g">${cell(26)}<div class="cell"><p>中の種族(技・曲・丈夫さ)だけモノリスを借りています。戦いに出る絵はヤドカリです。</p></div></div>
<h2>変わる台本 ${X.LINES.length}行</h2><table>${X.LINES.map(([n, k, , a, z]) => `<tr><td style="white-space:nowrap">${n}話<br>${PART[k]}</td><td>前「${a}」<br><b>後「${z}」</b></td></tr>`).join('')}</table>`,
  '01-B-e1': swapPage(0, 10), '02-B-e2': swapPage(10, 99),
  '03-B-name-C': `<h1>B 名前か台本を寄せる ${keys(X.RENAME).length + keys(X.LINEONLY).length}体</h1><h2>名前を寄せる ${keys(X.RENAME).length}体</h2><div class="g">${keys(X.RENAME).map(cell).join('')}</div><h2>台本の言葉だけ直す ${keys(X.LINEONLY).length}体</h2><div class="g">${keys(X.LINEONLY).map((n) => cell(n).replace('台本の言葉だけ直す', X.LINEONLY[n])).join('')}</div><h1 style="margin-top:22px">C 新しく描く ${cnt('C')}体(絵は2枚)</h1><p>絵は今の仮の姿です。</p><div class="g">${keys(X.NEW).map((n) => cell(n).replace('新しく描く', X.NEW[n])).join('')}</div>`,
};
for (let c = 1; c <= 12; c++) pages['ch' + String(c).padStart(2, '0')] = `<h1>第${c}章 ${ch[c].title || ''}</h1><div class="g">${all.filter((n) => at[n].c === c).map(cell).join('')}</div>`;
if (miss.size) throw new Error('絵が見つからない: ' + [...miss]);
(async () => { const br = await chromium.launch(); 
  await Promise.all(Object.entries(pages).map(async ([k, h]) => { const p = await br.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 }); const f = path.join(require('os').tmpdir(), `foe-${k}.html`); fs.writeFileSync(f, `<meta charset="utf-8"><style>${CSS}</style>${h}`); await p.goto('file://' + f); await p.screenshot({ path: path.join(__dirname, k + '.jpg'), type: 'jpeg', quality: 82, fullPage: true }); fs.unlinkSync(f); }));
  await br.close(); console.log(['済', 'A', 'B', 'C'].map((k) => k + cnt(k)).join(' '), '行', X.LINES.length); })();
