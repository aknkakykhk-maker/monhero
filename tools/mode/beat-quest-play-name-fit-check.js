#!/usr/bin/env node
// 演奏中の左上の札で、技の名前が1行に収まるか(「すりぬけテレポー/ト」のように1字だけ折れない)を、本物の画面で測る(窓口 2026-12-28)。
//   node tools/mode/beat-quest-play-name-fit-check.js [--sizes 390x844,390x664,375x553,360x640,320x568] [--shots <フォルダ>]
//   名前 = 隊に入れられる子の技・武器で覚える技・敵の技の全部。演奏を始めた画面の札へ、名前だけを順に入れて測る(収める動きは本物の beatQuestLaneFit)
//   見る事: 1行に収まる / 入らない時は2行を同じくらいに分ける(終わりの行が2字以下にならない。「・」がある名前はそこで折る)/ 字は10px以上 / 札の外へ出ない
//   保存は検査のブラウザの中だけ。通信は全部止める
'use strict';
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const arg = (key, fallback) => process.argv.includes(key) ? process.argv[process.argv.indexOf(key) + 1] : fallback;
const size = arg('--size', '');
if (!size) {
  // 共通の戦闘検査は1台ごとにブラウザーを閉じる。5サイズを順に調べ、失敗したサイズも残す。
  const sizes = arg('--sizes', '390x844,390x664,375x553,360x640,320x568').split(',');
  const shots = arg('--shots', '');
  if (shots) fs.mkdirSync(shots, { recursive: true });
  let bad = 0;
  for (const z of sizes) {
    console.log('技名の検査 ' + z);
    const run = spawnSync(process.execPath, [__filename, '--size', z, ...(shots ? ['--shots', shots] : [])], { stdio: 'inherit' });
    if (run.status !== 0) { bad++; console.error(`NG: ${z} ${run.error || run.signal || run.status}`); }
  }
  process.exitCode = bad ? 1 : 0;
} else {
  // 週替わりのボス画面に戦いを差し込まず、演奏復帰の検査と同じ手順で物語の実戦から演奏を開く。
  require('./lib/beat-quest-battle-page')(async ({ page, must, W, H, SHOTS, fresh, until, begin, ATK }) => {
    await fresh(5);
    await until('ally');
    await begin(ATK, size + ' 技名');
    await page.locator('[data-beat-quest-play-turn] .lb b').first().waitFor({ state: 'visible', timeout: 60000 });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const names = new Set(), foes = new Set(); for (const sp of Object.keys(BEAT_QUEST_ARM_MOVES)) { beatQuestTechsOf(sp).forEach((t) => names.add(t.name)); BEAT_QUEST_ARM_MOVES[sp].split('|').forEach((x) => x.split('>').forEach((n) => names.add(n))); [...Object.values(BEAT_QUEST_ARM_STEPS[sp] || {}), ...Object.values(BEAT_QUEST_ARM_LINE_NAMES[sp] || {})].forEach((x) => x.split(/[|/]/).forEach((n) => names.add(n))); }
      BEAT_QUEST_FOE_OWN.forEach((x) => foes.add(x.split('/')[1]));
      const box = document.querySelector('[data-beat-quest-play-turn]'), root = box.closest('[data-beat-quest-front]'), nm = box.querySelector('.lb b'), t = [...nm.childNodes].find((x) => x.nodeType === 3), was = t.data, out = { n: 0, bad: [], two: [], small: 99, long: 0, w: 0 };
      const put = (name) => { t.data = name; beatQuestLaneFit(root); const g = document.createRange(); g.selectNodeContents(t); const L = []; for (const c of g.getClientRects()) if (c.width > 0.5) { const l = L.find((x) => Math.abs(x.y - c.top) < 4); if (l) l.w += c.width; else L.push({ y: c.top, w: c.width }); } const fs = parseFloat(getComputedStyle(nm).fontSize), b = box.getBoundingClientRect(), all = g.getBoundingClientRect(); return { L, fs, over: all.right > b.right + 0.5 || all.left < b.left - 0.5 || all.bottom > b.bottom + 0.5, wide: b.width, long: box.hasAttribute('data-long'), gap: ((em, fc) => (!em || (fc && fc.getBoundingClientRect().width > 0) ? 0 : Math.max(0, Math.round(em.getBoundingClientRect().left - all.left - 1))))(box.querySelector('.lb em'), [...box.children].find((x) => !x.classList.contains('lb'))) }; };
      for (const [list, foe] of [[names, false], [foes, true]]) for (const name of list) { if (!name) continue; if (foe) box.classList.add('foe'); const m = put(name); if (foe) box.classList.remove('foe'); out.n++; out.w = Math.round(m.wide); out.small = Math.min(out.small, m.fs); if (m.long) out.long++; const last = m.L[m.L.length - 1]; if (m.gap) out.bad.push(`${name}: 「叩いて攻撃」の左が ${m.gap}px ずれる`); if (m.over) out.bad.push(`${name}: 札の外へ出る`); if (m.fs < 10) out.bad.push(`${name}: 字が ${m.fs}px`); if (m.L.length > 2 || (m.L.length === 2 && last.w < m.fs * 2.5)) out.bad.push(`${name}: 折れて、終わりの行が短い(${m.L.length}行)`); else if (m.L.length === 2) { out.two.push(name); const r = document.createRange(), i = name.indexOf('・'); if (i > 0 && i < name.length - 1) { r.setStart(t, i); r.setEnd(t, i + 1); const a = r.getBoundingClientRect().top; r.setStart(t, i + 1); r.setEnd(t, i + 2); if (Math.abs(r.getBoundingClientRect().top - a) < 4) out.bad.push(`${name}: 「・」でない所で折れる`); } } }
      const longest = [...names].sort((a, b) => b.length - a.length)[0]; out.longest = longest; put(window.__name || was); return out;
    });
    must(r.n > 100 && !r.bad.length, `${size}: 技の名前 ${r.n}個が、1行か、同じくらいの2行に収まる (札の幅 ${r.w}px・いちばん小さい字 ${r.small}px・顔の上の段へ移した ${r.long}個・2行 ${r.two.length}個${r.two.length ? `(${r.two.slice(0, 3).join('、')})` : ''}${r.bad.length ? ` / ${r.bad.length}個 NG: ${r.bad.slice(0, 5).join(' / ')}` : ''})`);
    if (SHOTS) { const L = [...new Set(['すりぬけテレポート', r.longest, ...r.two.slice(0, 1)])]; for (let i = 0; i < L.length; i++) { await page.evaluate((x) => { const box = document.querySelector('[data-beat-quest-play-turn]'); if (!box) return; const t = [...box.querySelector('.lb b').childNodes].find((y) => y.nodeType === 3); t.data = x; if (typeof beatQuestLaneFit === 'function') beatQuestLaneFit(box.closest('[data-beat-quest-front]')); }, L[i]); await page.screenshot({ path: path.join(SHOTS, `${size}-${i}.png`), clip: { x: 0, y: 0, width: W, height: 260 } }); } }
  });
}
