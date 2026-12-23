#!/usr/bin/env node
// 「ボタンの文字・記号が上下左右とも真ん中」(msx-ui-rules の offBtn)が、印を飾り(data-ki の ::before)で描くボタンも
// 正しく測っているかを確かめる。真ん中なら通り、印だけ・字だけ・上に積む形をわざと 4px ずらすと落ちること、
// 印が描かれていない時は字だけを測る前の形と同じ答えになること、本物の部品で組んだ同じボタンと 1px 以内で合うこと。
//   node tools/success/msx-ki-center-check.js
'use strict';
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const { msxUiRulesMeasure } = require('./msx-ui-rules');
let ng = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) ng += 1; };
const BASE = `*{box-sizing:border-box}body{margin:20px;font:700 15px sans-serif}.msx button{display:inline-flex;align-items:center;justify-content:center;width:160px;height:52px;border:0;padding:0;margin:4px}
.on [data-ki]::before{content:'';display:block;flex:none;width:28px;height:28px;margin:-7px 4px -7px 0;background:#c33}.on .col{flex-direction:column;width:60px;height:60px}.on .col[data-ki]::before{margin:0 0 2px}
.real{display:block;flex:none;width:28px;height:28px;margin:-7px 4px -7px 0}`;
const one = async (page, html, css = '', on = true) => {
  await page.setContent(`<style>${BASE}${css}</style><div class="msx ${on ? 'on' : ''}">${html}</div>`);
  const r = await page.evaluate(msxUiRulesMeasure); const left = await page.evaluate(() => document.querySelectorAll('[data-msx-probe]').length); return { off: r.offBtn, left };
};
// 本物の部品で組んだ時と、飾りで描いた時の、中身の真ん中の位置。検査の中の置き換えと同じ手順の答え合わせ
const T = '<button class="go" data-ki="x">記録</button>';
(async () => {
  const b = await chromium.launch({ executablePath: require('fs').existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined }); const page = await b.newPage({ viewport: { width: 500, height: 400 } });
  let r = await one(page, T); check('印+字が真ん中なら通る', r.off.length === 0, r.off.join()); check('測ったあとに、置き換えた部品が残らない', r.left === 0);
  r = await one(page, '<button class="go col" data-ki="x">記録</button>'); check('印を上に積む形も、真ん中なら通る', r.off.length === 0, r.off.join());
  r = await one(page, T, '.on [data-ki]::before{position:relative;left:-8px}'); check('印だけを外へずらす(全体の真ん中が4pxずれる)と落ちる', r.off.length === 1, r.off.join());
  r = await one(page, T, '.on [data-ki]{padding-left:8px}'); check('字と印をまとめて4pxずらすと落ちる', r.off.length === 1, r.off.join());
  r = await one(page, '<button class="go" data-ki="x"><span style="position:relative;left:8px">記録</span></button>'); check('字だけを外へずらす(全体の真ん中が4pxずれる)と落ちる', r.off.length === 1, r.off.join());
  r = await one(page, '<button class="go col" data-ki="x">記録</button>', '.on .col{padding-top:8px}'); check('上に積む形を4pxずらすと落ちる', r.off.length === 1, r.off.join());
  r = await one(page, '<button class="go">記録</button>', '.msx button{padding-left:8px}'); check('印の無いボタンも、これまでどおり4pxで落ちる', r.off.length === 1, r.off.join());
  r = await one(page, T, '', false); check('印が描かれていない(見た目が切の)時は、字だけを測って通る', r.off.length === 0, r.off.join());
  r = await one(page, T, '.msx button{padding-left:8px}', false); const r2 = await one(page, '<button class="go">記録</button>', '.msx button{padding-left:8px}', false); check('印が描かれていない時の答えは、data-ki の無いボタンと同じ', r.off.join() === r2.off.join(), `${r.off.join()} / ${r2.off.join()}`);
  r = await one(page, '<button class="go" data-ki="x" aria-label="記録"></button>', '.on [data-ki]::before{margin:0}'); check('字が無く印だけのボタンも、真ん中なら通る', r.off.length === 0, r.off.join());
  r = await one(page, '<button class="go" data-ki="x" aria-label="記録"></button>', '.on [data-ki]::before{margin:0}.msx button{padding-left:8px}'); check('字が無く印だけのボタンを4pxずらすと落ちる', r.off.length === 1, r.off.join());
  // 折り返し・印のマイナスの余白を含めて、本物の部品のボタンと同じ答えになるか
  for (const [n, tx, css] of [['1行', '記録', ''], ['2行に折れる', '記録を<br>見る', ''], ['すき間(gap)つき', '記録', '.msx button{gap:9px}']]) {
    const pos = async (html) => { await page.setContent(`<style>${BASE}${css}</style><div class="msx on">${html}</div>`); return page.evaluate(() => { const e = document.querySelector('button'); const g = document.createRange(); g.selectNodeContents(e); const q = [...g.getClientRects()]; const R = e.getBoundingClientRect(); const t = q.filter((x) => x.width && x.height); return { l: Math.min(...t.map((x) => x.left)) - R.left, r: Math.max(...t.map((x) => x.right)) - R.left }; }); };
    const real = await pos(`<button class="go"><i class="real"></i>${tx}</button>`); const fake = await pos(`<button class="go" data-ki="x">${tx}</button>`);
    check(`本物の部品と飾りで、字の右端の位置が1px以内で合う(${n})`, Math.abs(real.r - fake.r) <= 1, `${real.r.toFixed(1)} / ${fake.r.toFixed(1)}`);
    const a = await one(page, `<button class="go"><i class="real"></i>${tx}</button>`, `${css}.msx button{padding-left:14px}`); const c = await one(page, `<button class="go" data-ki="x">${tx}</button>`, `${css}.msx button{padding-left:14px}`); check(`ずらした時は、どちらも落ちる(${n})`, a.off.length === 1 && c.off.length === 1, `${a.off.join()} / ${c.off.join()}`);
  }
  await b.close(); console.log(ng ? `NG ${ng}件` : 'すべて OK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
