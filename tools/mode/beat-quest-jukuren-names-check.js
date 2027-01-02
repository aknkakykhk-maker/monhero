#!/usr/bin/env node
// 武器の熟練の技の名前(39-beat-quest-jukuren.jsx の BEAT_QUEST_JUKUREN_NAMES)の決まりを見る。保存・通信なし。
//   node tools/mode/beat-quest-jukuren-names-check.js                … 抜け・長さ(9字まで)・もとの技が見えない名前・同じ育ち方・今ある技と同じ名前・似すぎる名前を数える(1つでもあれば赤)
//   node tools/mode/beat-quest-jukuren-names-check.js --md <ファイル> … 社長に見せる一覧(md)を書く
//   node tools/mode/beat-quest-jukuren-names-check.js --shoot <dir>  … 種族ごとの一覧の写真(武器・もとにした技・育ち方・ランク1〜5)
'use strict';
const fs = require('node:fs'), path = require('node:path'), ROOT = path.resolve(__dirname, '../..'), { Q } = require('./beat-quest-port-run');
const MAX = 9, N = Q.BEAT_QUEST_JUKUREN_NAMES, K = Q.BEAT_QUEST_JUKUREN_KINDS, SP = { Mocchi: 'モッチー', Tiger: 'ライガー', Suezo: 'スエゾー' }, bad = [];
// もとにする技(1つか2つ)・名前に残る字(ランク1〜4に必ず入る。ランク5は変わり切ってよい)・育ち方(39組で同じ物を使わない)
const MOTO = Object.fromEntries(Object.entries({
  Mocchi: `stick もんた もんた 太鼓の音がお祭りになる
hammer もっちゃん もっちゃん もちつきの音が重くなる
bell ぺろりん りん 鈴の音から春へ
gauntlet もっさん もっさん おすもうの格が上がる
axe ガッチャー ガッチャー 割る物が大きくなる
sword 枝垂ざくら ざくら 桜の咲き方が進む
chakram ローリンモッチ ローリン 輪の家族がふえる
flute さくら吹雪 さくら 風が強くなる
spear もちき もちき 飛ぶ距離がのびる
greatsword もっちゃん・もっさん・もっさま もっ 名前ごと大きくなり山になる
cannon モッチ砲 モッチ砲 弾が大きく遠くへ
knuckle ガッチョ・ガッチャー ガッチ 社長の見本`,
  Tiger: `claw ひっかき ひっかき 爪に氷と雷が宿る
katana 冷気弾・雷撃 冷気|雷 社長の見本
spear 突き刺し 刺し 突く高さが上がる
chakram 空中回転アタック・ブリザード 回転 回る数がふえる
dagger 影撃 影 影の数がふえる
sword ワンツー・コンビネーション ワンツー|コンビ 1体の技が群れの技になる
greatsword たいあたり 斬り|たいあたり 助走から捨て身へ
gauntlet 冷気弾・ブリザード 冷気|ブリザード|氷 氷の壁が厚くなる
scythe かみつき かみつき 食べる物が月になる
axe 雷撃・落雷共鳴 雷 落ちる雷がふえる
bell 落雷共鳴 共鳴 ひびく場所が広がる
knuckle ワンツー ワンツー 手数の止めが外れる
flag 終狼咆哮 咆哮 子狼が王になる`,
  Suezo: `whip なめる なめ|ベロ 社長の見本
tome テレパシー テレパシー 読む相手が広がる
staff 熱視線 熱視線 熱が上がる
baton ラブインパクト ラブ|インパクト 恋が実る
flute 歌う ハモ|歌 声が大きくなる
bell キッス・なめキッス キッス 朝から夜まで
fan テレポート テレポート だんだん帰れなくなる
spear しっぽアタック しっぽ バネからドリルへ
dagger かみつき がみ|かみつき かむ本気が上がる
chakram サイコキネシス サイコ 回す物が乗り物になる
sword ベロビンタ ベロ みね打ちから真剣へ
hammer クロノキネシス クロノ 止める時間がのびる
cannon ツバはき ツバ|はき はく物が目玉になる
mirror 食う 食 食べる量がふえる`,
}).map(([sp, t]) => [sp, Object.fromEntries(t.split('\n').map((l) => { const [f, moto, sign, how] = l.split(' '); return [f, { moto: moto.split('・'), sign: new RegExp(sign), how }]; }))]));
const { rankOf } = require('./beat-quest-tech-rank');
// 本体と資料のデータに書かれた文字の全部(自分の表は除く)。ほかの種族・普段の技・EX・合体技・伝説の技・モンスターサクセスの技まで、まとめて見られる
const dir = (d, re) => fs.readdirSync(path.join(ROOT, d)).filter((f) => re.test(f)).map((f) => path.join(d, f));
const read = (f) => { const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); return f.endsWith('39-beat-quest-jukuren.jsx') ? s.replace(/const BEAT_QUEST_JUKUREN_NAMES = [\s\S]*?\n\}\)/, '') : s; };
const names28 = 'docs/progress/beat-quest-names28-2027-01-01/names.txt', files = [...dir('monster-hero/src/parts', /\.jsx$/), ...dir('monster-hero/data', /\.js$/), ...(fs.existsSync(path.join(ROOT, names28)) ? [names28] : [])], text = files.map(read);
const old = new Map(); const put = (n, from) => { if (typeof n === 'string' && n.length > 1 && !old.has(n)) old.set(n, from); };
for (const [sp, T] of Object.entries(Q.BEAT_QUEST_ARM_TRIAL)) for (const S of Object.values(T)) for (const x of S) if (Array.isArray(x)) put(x[0], sp);
for (const [sp, x] of Object.entries(Q.BEAT_QUEST_EX)) put(x.name, sp + 'のEX'); for (const x of Q.BEAT_QUEST_COMBOS) put(x.name, '合体技');
const pair = (s) => { const t = s.replace(/[のをでがにも]/g, ''); return new Set([...t].slice(1).map((c, i) => t[i] + c)); }, near = (a, b) => { const A = pair(a), B = pair(b); let n = 0; for (const x of A) if (B.has(x)) n++; return n / Math.max(1, A.size + B.size - n); };
const all = [];
for (const sp of Object.keys(SP)) { const want = Q.BEAT_QUEST_ARM_CAN[sp], have = Object.keys(N[sp] || {});
  for (const f of want) if (!have.includes(f)) bad.push(`${SP[sp]}の${K[f].name}: 名前が無い`); for (const f of have) if (!want.includes(f)) bad.push(`${SP[sp]}の${f}: 使えない武器`);
  for (const f of have) { if (N[sp][f].length !== 5) bad.push(`${SP[sp]}の${f}: ${N[sp][f].length}個`); N[sp][f].forEach((n, i) => all.push({ sp, f, rank: i + 1, n })); } }
// ランク5の自分の動きの名簿(BEAT_QUEST_BOUT_OWN・味方を助ける技は BEAT_QUEST_BOUT_JKHELP)に1回だけ出る自分の名前は、正しいので外してから比べる
{ const k = files.findIndex((f) => f.endsWith('39-beat-quest-bout.jsx')); for (const x of all) if (x.rank === 5 && (Q.BEAT_QUEST_BOUT_OWN[x.sp][1].includes(x.n) || (Q.BEAT_QUEST_BOUT_JKHELP[x.sp] || []).includes(x.n))) text[k] = text[k].replace(x.n, ''); }
const same = (a, b) => a.sp === b.sp && a.f === b.f;
all.forEach((x, i) => { const at = `${SP[x.sp]}の${K[x.f].name} ランク${x.rank}「${x.n}」`;
  if ([...x.n].length > MAX) bad.push(`${at}: ${[...x.n].length}字`); const M = MOTO[x.sp][x.f]; if (x.rank < 5 && !M.sign.test(x.n)) bad.push(`${at}: もとの技(${M.moto.join('・')})が見えない`);
  for (const [n, r] of rankOf(x.sp)) if (r === 5 && x.n.includes(n)) bad.push(`${at}: 取っておく技「${n}」が入っている`);
  files.forEach((f, k) => { if (text[k].includes(x.n)) bad.push(`${at}: ${f} にもう有る`); });
  for (const [n, from] of old) if (!M.moto.some((m) => n === m || (x.n.includes(m) && n.includes(m))) && near(x.n, n) >= 0.5) bad.push(`${at}: ${from}「${n}」と似ている`);
  for (const y of all.slice(i + 1)) if (x.n === y.n || (!same(x, y) && near(x.n, y.n) >= 0.5)) bad.push(`${at}: ${SP[y.sp]}の${K[y.f].name}「${y.n}」と似ている`); });
for (const sp of Object.keys(SP)) for (const [f, m] of Object.entries(MOTO[sp])) for (const t of m.moto) if (!rankOf(sp).has(t)) bad.push(`${SP[sp]}の${K[f].name}: もとの技「${t}」は、もともとの技に無い`);
{ const how = Object.values(MOTO).flatMap((x) => Object.values(x).map((m) => m.how)).filter((h) => h !== '社長の見本'); how.forEach((h, i) => { if (how.indexOf(h) !== i) bad.push(`育ち方「${h}」が2組にある`); }); }
if (all.filter((x) => x.rank === 5 && x.n.startsWith('超')).length > 2) bad.push('ランク5が「超」で始まる組が、3つ以上ある');
const md = process.argv.indexOf('--md'); if (md > 0) fs.writeFileSync(path.resolve(process.argv[md + 1]), `# 武器の熟練の技の名前

モッチー・ライガー・スエゾーが使える武器39組 × 技ランク1〜5 = ${all.length}個。**社長が決めた名前**(r1226-871「この名前で進める」)。覚える熟練度: ランク1 = Lv.5・2 = Lv.15・3 = Lv.30・4 = Lv.50・5 = Lv.100。

- 決まり(社長 r1226-862・866): その種族のもともとの技から、ランクで育っていく / 同じ育ち方を39組で繰り返さない / ${MAX}字まで / 今ある技・EX・合体技・ほかのモンスターの技と同じ名前は0個(機械で見た)
${Object.keys(SP).map((sp) => `\n## ${SP[sp]}\n\n| 武器 | もとにした技 | ランク1 | ランク2 | ランク3 | ランク4 | ランク5 |\n| --- | --- | --- | --- | --- | --- | --- |\n${Object.entries(N[sp]).map(([f, l]) => `| ${K[f].name} | ${MOTO[sp][f].moto.join('・')} | ${l.join(' | ')} |`).join('\n')}\n`).join('')}`);
if (bad.length) { console.error(bad.join('\n')); console.error(`\nNG: ${bad.length}件`); process.exitCode = 1; } else console.log(`OK: ${all.length}個の名前に、抜け・重なり・似すぎ・長すぎなし(比べた技 ${old.size}個と、本体の文字の全部)`);
const sh = process.argv.indexOf('--shoot'); if (sh > 0) (async () => {
  const out = path.resolve(process.argv[sh + 1]), ally = fs.readFileSync(path.join(ROOT, 'monster-hero/data/ally-monsters.js'), 'utf8'), img = fs.readFileSync(path.join(ROOT, 'monster-hero/data/images/images-ally.js'), 'utf8'); fs.mkdirSync(out, { recursive: true });
  const face = (sp) => { let k = /faceIconUrl:\s*([A-Z0-9_]+)/.exec(ally.slice(ally.search(new RegExp(`\\b${sp}:\\s*\\{\\s*id:`))))[1], u; for (let j = 0; j < 4 && !u; j++) { const m = new RegExp(`const ${k}\\s*=\\s*(?:"([^"?]+)|([A-Z0-9_]+))`).exec(img); u = m[1]; k = m[2]; } return `data:image/${path.extname(u).slice(1)};base64,${fs.readFileSync(path.join(ROOT, 'monster-hero', u)).toString('base64')}`; };
  const LV = [5, 15, 30, 50, 100], page = (sp) => { const R = [...rankOf(sp)], own = new Set([...Q.BEAT_QUEST_BOUT_OWN[sp][1], ...(Q.BEAT_QUEST_BOUT_JKHELP[sp] || [])]); return `<!doctype html><meta charset=utf8><style>*{box-sizing:border-box}body{margin:0;width:1180px;background:#f4ecdc;color:#2b2118;font-family:IPAPGothic,sans-serif;padding:16px 14px 18px}.h{display:grid;grid-template-columns:88px 1fr;gap:14px;align-items:center}.h img{width:88px;height:88px;object-fit:contain}h1{font-size:30px;margin:0}.h p{font-size:18px;margin:4px 0 0;color:#8a3b12}.o{font-size:17px;line-height:1.6;background:#fffaf0;border:1px solid #d3bf9c;border-radius:8px;padding:8px 12px;margin:12px 0}.o p{margin:0;padding-left:110px;text-indent:-110px}.o span{display:inline-block;width:110px;text-indent:0;color:#6b5843}table{width:100%;border-collapse:collapse;table-layout:fixed}th{font-size:16px;text-align:left;padding:5px 7px;background:#3c4a40;color:#fff}th:first-child{width:74px}th:nth-child(2){width:178px}td{border-top:1px solid #d9c9ab;padding:7px;vertical-align:middle;background:#fffaf0;font-size:18px;font-weight:bold;white-space:nowrap}td:first-child{font-size:17px;background:#efe3cb}td:nth-child(2){background:#e6f1df;color:#1f6b4a;font-size:15px;white-space:normal}td:nth-child(2) i{display:block;font-style:normal;font-weight:normal;font-size:13px;color:#6b5843}td.m{background:#fde6a6}.f{font-size:15px;color:#6b5843;margin:10px 0 0}</style>
<div class=h><img src="${face(sp)}"><div><h1>${SP[sp]}の熟練の技の名前</h1><p>もともとの技から育っていく名前。社長の決まり(r1226-871)。</p></div></div>
<div class=o>${[1, 2, 3, 4, 5].map((r) => `<p><span>${r === 5 ? '5 取っておく' : `もとの技 ${r}`}</span>${R.filter(([, q]) => q === r).map(([n]) => n).join('・')}</p>`).join('')}</div>
<table><tr><th>武器<th>もとにした技・育ち方${LV.map((l, i) => `<th>ランク${i + 1}(Lv.${l})`).join('')}</tr>${Object.entries(N[sp]).map(([f, l]) => `<tr><td>${K[f].name}<td>${MOTO[sp][f].moto.map((t) => `<span style="display:inline-block">${t}</span>`).join('・')}<i>${MOTO[sp][f].how}</i>${l.map((n, i) => `<td${i === 4 && own.has(n) ? ' class=m' : ''}>${n}`).join('')}</tr>`).join('')}</table><p class=f>黄色 = 自分の動きがもうできているランク5。名前は動きに合わせた。</p>`; };
  const b = await require('playwright').chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}); let cut = 0;
  await Promise.all(Object.keys(SP).map(async (sp, i) => { const g = await b.newPage({ viewport: { width: 1180, height: 800 }, deviceScaleFactor: 2 }); await g.setContent(page(sp)); await g.evaluate(() => Promise.all([...document.images].map((x) => x.decode()))); cut += await g.evaluate(() => [...document.querySelectorAll('td')].filter((e) => e.scrollWidth > e.clientWidth + 1).length); await g.screenshot({ path: path.join(out, `names-${i + 1}-${sp}.jpg`), type: 'jpeg', quality: 88, fullPage: true }); }));
  await b.close(); console.log(`写真 3枚: ${out} / はみ出し ${cut}`); if (cut) process.exitCode = 1;
})();
