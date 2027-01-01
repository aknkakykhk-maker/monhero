// 立ち絵の顔の、直す前と後を並べた写真。node <これ> <出力フォルダ> [1,2 … 章。3 は、あつの顔だけを足す前と後]   先に node tools/build.js(約1分)
//   直す前 … 同じ版のまま、顔の決め方だけを前の形(前の台詞の顔が残る)に差し替えて撮る
'use strict';
const fs = require('node:fs'), path = require('node:path'), R = path.resolve(__dirname, '../../../..'), T = path.join(R, 'tools');
const { chromium } = require(require.resolve('playwright', { paths: [T, '/opt/node22/lib/node_modules'] })), sharp = require(require.resolve('sharp', { paths: [T] }));
const { openQuest, chrome } = require(path.join(T, 'mode/beat-quest-port-browser'));
const out = path.resolve(process.argv[2] || 'shots'), chs = (process.argv[3] || '1,2').split(',').map(Number), isle = chs.includes(3);
// [章, 話, 場面, ページの文の一部, 名前]
const ALL = [
  [1, 1, 'end', '王様が、守ったかけらを', '1話 王様に返す'], [1, 2, 'start', 'わかんない。ちっちゃい頃', '2話 鼻歌'], [1, 3, 'start', 'つぼに手を伸ばす', '3話 つぼ'], [1, 4, 'start', '誰かぶら下がっている', '4話 羽根'],
  [1, 6, 'start', 'すっごい大事なお仕事', '6話 大事な仕事'], [1, 7, 'start', '壁の影が一つ', '7話 影'], [1, 8, 'start', '取ったの、あなたたち', '8話 楽団'], [1, 9, 'end', 'だから、鐘を鳴らしに', '9話 帰り道'],
  [2, 1, 'start', 'みゅあだけが、来たほう', '11話 空'], [2, 1, 'mid', '沖には小さな帆', '11話 沖の帆'], [2, 1, 'end', '灯台の窓で、また白い', '11話 手袋'], [2, 1, 'end', '両手を振った', '11話 手を振る'],
  [2, 2, 'end', '守ってくれて、ありがと', '12話 番人'], [2, 3, 'end', 'しょんぼりと綱を', '13話 力持ち'], [2, 4, 'end', '仲間加入', '14話 仲間'], [2, 5, 'mid', 'まだ帆が描いてない', '15話 楽譜'],
  [2, 6, 'end', '短く一度、引かれた', '16話 返事'], [2, 7, 'mid', '座らないんだ', '17話 いす'], [2, 8, 'start', '今日が、3日目', '18話 3日目'], [2, 10, 'start', '音符がもがいている', '20話 音符'], [2, 10, 'end', 'いちばんに立ち上がった', '20話 もう1回'],
  [3, 1, 'start', '左ひれが大きく振られる', '21話 左ひれ'], [3, 1, 'start', '荷物をさらっていく', '21話 さらわれる'], [3, 1, 'mid', 'かばんが横に走りだした', '21話 かばん'], [3, 3, 'end', '指が空をつかんだ', '23話 空をつかむ'],
  [3, 8, 'mid', '溝にはまっている', '28話 荷車'], [3, 9, 'end', '白線を越えた', '29話 ゴール'],
], LINES = ALL.filter((l) => chs.includes(l[0]));
const old = (src) => isle ? src.replace(/(mood:\s*\{)\s*"atsu":\s*"\w+",?/g, '$1') : src.replace(/const beatQuestStandSaid = \(script, step, id, stop = false\) => \{/, (m) => m + `
  for (let i = step; i >= 0; i--) { const l = script[i]; if (l && storyBaseWho(l.who) === id) return { e: l.e || 'normal', who: l.who }; if (stop && l && l.bg) break; } return { e: 'normal', who: '' };`).replace(/(e:\s*")angry("(?:,|\s)+t:\s*"村の太鼓の音)/, '$1excited$2');
(async () => {
  fs.mkdirSync(out, { recursive: true }); const br = await chromium.launch({ executablePath: chrome }), bad = [], got = {};
  const shoot = async (when, lines) => {
    const wrap = when === '後' ? br : { newContext: async (o) => { const c = await br.newContext(o), route = c.route.bind(c); c.route = async (m, h) => { await route(m, h); await route(/\.js(\?|$)/, async (r) => { const f = path.join(R, decodeURIComponent(new URL(r.request().url()).pathname)); if (!fs.existsSync(f)) return r.fallback(); const s = fs.readFileSync(f, 'utf8'), x = old(s); return x === s ? r.fallback() : r.fulfill({ contentType: 'text/javascript', body: x }); }); }; return c; } };
    const { page, errors } = await openQuest(wrap, { slot: 1, island: isle });
    for (const [ch, ep, part, text, name] of lines) {
      const id = `bq_ch${ch}_ep${ep}_${part}`; await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate((id) => { window.mhBeatQuestPlayStory(id); }, id); await page.waitForSelector(`[data-event-story="${id}"]`, { timeout: 15000 });
      let hit = false; for (let i = 0; i < 150 && hit === false; i++) { await page.waitForTimeout(110); hit = await page.evaluate((t) => { const s = document.querySelector('[data-event-story]'); if (!s) return 'gone'; if (s.innerText.replace(/\s+/g, '').includes(t.replace(/\s+/g, ''))) return true; (s.querySelector('[data-story-sheet]') || s).click(); return false; }, text); }
      if (hit !== true) { bad.push(`${when} ${name}: 行が出ない`); continue; }
      for (const [w, h] of [[390, 844], [844, 390]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(w === 390 ? 900 : 700); got[`${name}|${when}|${w}`] = await page.screenshot({ type: 'jpeg', quality: 90 }); }
      for (let i = 0; i < 20 && await page.evaluate(() => { const s = document.querySelector('[data-event-story]'); if (!s) return false; [...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.textContent.trim()))?.click(); return true; }); i++) await page.waitForTimeout(150);
    }
    bad.push(...errors); await page.context().close();
  };
  const half = (k) => LINES.filter((_, i) => i % 2 === k);
  await Promise.all(['前', '後'].flatMap((w) => [shoot(w, half(0)), shoot(w, half(1))])); await br.close();
  for (const ch of chs) for (const w of [390, 844]) {
    const names = LINES.filter((l) => l[0] === ch).map((l) => l[4]), tw = w === 390 ? 250 : 480, th = Math.round(tw * (w === 390 ? 844 / 390 : 390 / 844)), cols = w === 390 ? (ch === 1 ? 4 : ch === 2 ? 5 : 3) : 2, cw = tw * 2 + 16, rh = th + 34, rows = Math.ceil(names.length / cols), comp = [];
    for (const [i, n] of names.entries()) { const x = (i % cols) * cw, y = Math.floor(i / cols) * rh;
      comp.push({ input: Buffer.from(`<svg width="${cw}" height="32"><text x="4" y="23" font-size="19" font-weight="700" font-family="Noto Sans CJK JP,sans-serif" fill="#fff">${n}  前 → 後</text></svg>`), left: x, top: y });
      for (const [k, when] of ['前', '後'].entries()) { const b = got[`${n}|${when}|${w}`]; if (b) comp.push({ input: await sharp(b).resize(tw, th).toBuffer(), left: x + k * (tw + 4), top: y + 32 }); } }
    await sharp({ create: { width: cols * cw, height: rows * rh, channels: 3, background: '#222' } }).composite(comp).jpeg({ quality: 82 }).toFile(path.join(out, `立ち絵の前後-第${ch}章-${w === 390 ? '縦390' : '横844'}.jpg`));
  }
  console.log(bad.length ? 'NG\n' + bad.join('\n') : 'OK');
})().catch((e) => { console.error(e); process.exit(1); });
