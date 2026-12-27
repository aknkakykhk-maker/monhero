// selcmp.js <写し> <PRの置き場> <混ぜる件数> [種]: 検査の選び方(run-checks.js)を直した時に、main の選び方から外れる検査が無いかを比べる
//   先に写しの tools/ へ、main の run-checks.js を run-checks-old.js(中の ./run-checks-deps を ./run-checks-deps-old に替える)、run-checks-deps.js を run-checks-deps-old.js の名で置く
//   PRの置き場 … gh api …/pulls/<番号>/files の [{f:filename,p:patch,s:status}] を <番号>.json で。60件×3通り+混ぜ20件で80秒
//   わざと壊した版でも回し、もれが出る事を先に確かめる
const fs = require('fs'), path = require('path'); const [, , ROOT, PRS, CNT, SEED] = process.argv; process.chdir(ROOT);
const O = require(path.join(ROOT, 'tools/run-checks-old.js')), N = require(path.join(ROOT, 'tools/run-checks.js'));
const times = JSON.parse(fs.readFileSync('tools/run-checks-times.json', 'utf8')); const T = times.times || times.sec || times;
const cache = {}; const setup = (m, dep) => { const areas = m.discoverAreas(); const all = new Set(); for (const [n, l] of areas) if (!['required', 'ci'].includes(n)) for (const c of l) all.add(c); return { m, areas, idx: require(path.join(ROOT, dep)).buildDepIndex([...all]) }; };
const A = setup(O, 'tools/run-checks-deps-old.js'), B = setup(N, 'tools/run-checks-deps.js');
const quiet = f => { const l = console.log; console.log = () => {}; try { return f(); } finally { console.log = l; } };
const run = ({ m, areas, idx }, files, hunks) => quiet(() => { const p = m.planForChanges(files, areas, false, 60, idx, hunks); const night = new Set(m.nightlyOnly(p.picked, p.kind, T, p.reads, p.forcedSpecific)); return { picked: new Set(p.picked), pr: new Set(p.picked.filter(c => !night.has(c))), p }; });
let n = 0, bad = 0, lostAll = new Map(), addSum = 0, addMax = 0, addSec = 0, secOld = 0; const sec = s => [...s].reduce((a, c) => a + (Number(T[c]) || 0), 0);
const cmp = (name, files, hunks) => { n++; const a = run(A, files, hunks), b = run(B, files, hunks); const lost = [...a.pr].filter(c => !b.pr.has(c)), lostPick = [...a.picked].filter(c => !b.picked.has(c)), add = [...b.pr].filter(c => !a.pr.has(c)); addSum += add.length; addMax = Math.max(addMax, add.length); addSec += sec(add); secOld += sec(a.pr);
  if (lost.length || lostPick.length) { bad++; for (const c of new Set([...lost, ...lostPick])) lostAll.set(c, (lostAll.get(c) || 0) + 1); if (bad <= 8) console.log(`もれ ${name}(${files.length}ファイル): PRから ${lost.slice(0, 6).join(', ') || 'なし'} / 選びから ${lostPick.slice(0, 4).join(', ') || 'なし'} 理由(前) ${lost.slice(0, 2).map(c => `${a.p.kind.get(c)}→${b.p.kind.get(c)}`).join(' ')}`); } return add; };
const hunksOf = list => { const h = new Map(); for (const { f, p, s } of list) { if (!/^monster-hero\/src\/parts\/[^/]+\.jsx$/.test(f) || !fs.existsSync(f) || s === 'added' || !p) continue; const ranges = [], text = []; let ln = 0; for (const l of p.split('\n')) { const m = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(l); if (m) { ln = +m[1]; continue; } if (l[0] === '+') { ranges.push([ln, ln]); text.push(l.slice(1)); ln++; } else if (l[0] === '-') { ranges.push([Math.max(1, ln), ln + 1]); text.push(l.slice(1)); } else ln++; } h.set(f, { ranges, text: text.join('\n') }); } return h; };
const prs = fs.readdirSync(PRS).map(x => { try { return [x, JSON.parse(fs.readFileSync(path.join(PRS, x), 'utf8'))]; } catch { return null; } }).filter(x => x && x[1].length);
for (const [x, l] of prs) { const files = l.map(e => e.f); cmp('PR ' + x, files, hunksOf(l)); cmp('PR逆順 ' + x, [...files].reverse(), hunksOf(l)); cmp('PR行なし ' + x, files, null); }
console.log(`実物 ${prs.length}件×3: もれ ${bad}/${n}・足された平均 ${(addSum / n).toFixed(1)}本 最大 ${addMax}本・時間の見込み ${(secOld / n / 60).toFixed(0)}分 → +${(addSec / n / 60).toFixed(1)}分(1台で回した時の合計)`);
// 混ぜた物
let sd = +SEED || 11; const rnd = () => (sd = (sd * 1103515245 + 12345) >>> 0) / 2 ** 32, pick = a => a[Math.floor(rnd() * a.length)];
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const q = d + '/' + e.name; if (e.isDirectory()) { if (!/node_modules|\/out$|art-sources/.test(q)) walk(q, o); } else o.push(q); } return o; };
const parts = walk('monster-hero/src/parts').filter(f => f.endsWith('.jsx')), tools = walk('tools').filter(f => f.endsWith('.js') && !/-old\.js$/.test(f)), data = [...walk('monster-hero/data'), ...walk('monster-hero/rhythm-charts')].filter(f => /\.js$/.test(f)), art = [...walk('monster-hero/images'), ...walk('monster-hero/audio')];
const dirs = [...new Set(art.map(path.dirname))]; const lens = new Map(); const len = f => { if (!lens.has(f)) lens.set(f, fs.readFileSync(f, 'utf8').split('\n').length); return lens.get(f); };
const n0 = n, bad0 = bad; addSum = addMax = addSec = secOld = 0;
for (let i = 0; i < +CNT; i++) { const files = new Set(); const k = pick([1, 2, 4, 10, 30]); for (let j = 0; j < k; j++) { const r = rnd(); files.add(r < .45 ? pick(parts) : r < .6 ? pick(tools) : r < .75 ? pick(data) : (d => pick(art.filter(a => path.dirname(a) === d)))(pick(dirs))); }
  const l = [...files], h = new Map(); if (rnd() < .85) for (const f of l) if (parts.includes(f)) { const L = len(f), c = pick([1, 1, 3, 12]); h.set(f, { ranges: Array.from({ length: c }, () => { const a = 1 + Math.floor(rnd() * L); return [a, Math.min(L, a + pick([0, 2, 20]))]; }), text: '' }); }
  cmp('混ぜ' + i, l, h.size ? h : null); }
console.log(`混ぜ ${n - n0}件: もれ ${bad - bad0}・足された平均 ${(addSum / (n - n0)).toFixed(1)}本 最大 ${addMax}本・+${(addSec / (n - n0) / 60).toFixed(1)}分`); console.log('もれた検査', JSON.stringify([...lostAll].slice(0, 20)));
