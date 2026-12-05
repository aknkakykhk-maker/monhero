#!/usr/bin/env node
// ゲームらしいボタンの形(ui-rules スキル §3・r1205-038)の試作の画面を作って撮る。
//   node tools/ui/game-buttons-shoot.js            試作の頁を作り直し、止め絵を撮る
//   node tools/ui/game-buttons-shoot.js --no-shot  頁だけ作り直す
// 頁: docs/progress/ui-rules-buttons-2026-12-05/proto/index.html(ブラウザで開けば押して確かめられる。?scene=main など)
// 止め絵: docs/progress/ui-rules-buttons-2026-12-05/shots/<場面>-390.png・<場面>-320.png
// 本物の CSS(monster-hero/index.html の <style>)と本物の部品(src/parts/41-game-buttons.jsx)で描くので、
// 部品を直したらこの道具を回し直せば止め絵も合う。
const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs/progress/ui-rules-buttons-2026-12-05');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const styles = [...read('monster-hero/index.html').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
const js = babel.transformSync(`${read('monster-hero/src/parts/41-game-buttons.jsx')}\n${read('tools/ui/game-buttons-proto.jsx')}`, {
  presets: [[require.resolve('@babel/preset-react'), { runtime: 'classic' }]], babelrc: false, configFile: false, compact: true,
}).code;
const html = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ボタンの形の試作</title>
<!-- tools/ui/game-buttons-shoot.js が作る。手で直さない -->
<style>${styles}
html,body{margin:0;background:#0b1224;color:#eef2ff;font-family:'Hiragino Kaku Gothic ProN','Hiragino Sans','Noto Sans JP','Yu Gothic',system-ui,sans-serif}
button{font-family:inherit}</style></head>
<body class="mh-app"><div id="root"></div>
<script src="../../../../monster-hero/vendor/react.production.min.js"></script>
<script src="../../../../monster-hero/vendor/react-dom.production.min.js"></script>
<script>${js.replace(/<\/script/g, '<\\/script')}
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(GameButtonsProto));</script>
</body></html>
`;
fs.mkdirSync(path.join(OUT, 'proto'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'proto/index.html'), html);
console.log('頁を作りました: docs/progress/ui-rules-buttons-2026-12-05/proto/index.html');
if (process.argv.includes('--no-shot')) process.exit(0);

(async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
  const errors = [];
  let over = 0;
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    page.on('pageerror', e => errors.push(String(e)));
    for (const scene of ['main', 'plates', 'toggle', 'tap', 'icon']) {
      await page.goto(`file://${path.join(OUT, 'proto/index.html')}?scene=${scene}`);
      await page.waitForSelector('[data-proto-root]');
      await page.waitForTimeout(400);
      // 「これから」の部品で、字が枠からはみ出す・横に送れる物が無いかを測る
      const bad = await page.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > window.innerWidth) out.push('頁が横に送れる');
        document.querySelectorAll('.mhg-plate,.mhg-tag,.mhg-chip,.mhg-seg > button,.mhg-flip-face').forEach(el => {
          if (el.scrollWidth > el.clientWidth + 1) out.push(`字がはみ出す: ${el.textContent.trim().slice(0, 16)}`);
          const r = el.getBoundingClientRect();
          if (!el.classList.contains('mhg-chip') && !el.classList.contains('mhg-flip-face') && r.height < 44) out.push(`44px より低い: ${el.textContent.trim().slice(0, 16)} (${Math.round(r.height)}px)`);
        });
        return out;
      });
      bad.forEach(b => { over++; console.log(`× ${scene} ${w}×${h}: ${b}`); });
      await page.locator('[data-proto-root]').screenshot({ path: path.join(OUT, 'shots', `${scene}-${w}.png`) });
    }
    await page.close();
  }
  await browser.close();
  errors.forEach(e => console.log(`× 頁のエラー: ${e}`));
  console.log(over || errors.length ? `NG: ${over + errors.length} 件` : 'OK: 止め絵 10 枚(はみ出し・低いボタン・頁のエラーなし)');
  process.exit(over || errors.length ? 1 : 0);
})();
