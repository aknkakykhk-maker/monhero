#!/usr/bin/env node
// 島の箱を単独で動かす。絵と部品は本体、音だけ呼び出しを数える。SHOT_DIR があれば写真を残す。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const js = require('@babel/core'), browser = require('playwright')[process.env.BQ_BROWSER || 'chromium'];
const root = path.resolve(__dirname, '../../monster-hero'), dir = process.env.SHOT_DIR;
const code = fs.readFileSync(path.join(root, 'src/parts/39-beat-quest-island-box.jsx'), 'utf8');
const row = fs.readFileSync(path.join(root, '../docs/progress/beat-quest-story-2026-12-11/ch3-script.md'), 'utf8').split('\n').find((l) => l.includes("islandBox:'cape'"));
const line = / t:'([^']+)'/.exec(row)[1];
const app = js.transformSync(code + '\nwindow.draw=(kind,bg,t)=>ReactDOM.render(<BeatQuestIslandBox key={++window.seq} line={{ islandBox:kind,t }} bg={bg} id="bq_ch3" step={0} onDone={()=>window.end++}/>,document.querySelector("main"));', { presets: [require('@babel/preset-react')] }).code;
const run = async () => {
  const b = await browser.launch({ headless: true, executablePath: process.env.BQ_EXECUTABLE || require('./beat-quest-port-browser').chrome });
  try {
    if (dir) fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ hasTouch: true, reducedMotion: 'reduce' });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.route('**/*', (rt) => {
      const url = new URL(rt.request().url());
      if (url.pathname === '/') return rt.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><main></main></html>' });
      if (url.pathname.startsWith('/images/')) {
        const file = path.join(root, url.pathname);
        if (fs.existsSync(file)) return rt.fulfill({ path: file });
        errors.push(url.pathname);
      }
      return rt.abort();
    });
    await p.goto('http://island.test/');
    for (const name of ['react', 'react-dom']) await p.addScriptTag({ path: path.join(root, 'vendor/' + name + '.production.min.js') });
    await p.addScriptTag({ content: 'var seq=0,end=0,bells=[];const Audio_={fgPlaySeFile:(f,o)=>bells.push(o.rate)},assistantFullBodyImageOf=(a,e)=>"images/assistant/"+(a==="mua"?"fullbody-view":"fullbody")+"/"+a+"__"+e+".webp";\n' + app });
    const tap = (name) => p.locator('[data-bq-box-' + name + ']').tap({ timeout: 3000 });
    const draw = (kind) => p.evaluate(([k, text]) => {
      window.bells.length = 0; window.end = 0;
      const bg = k === 'pack' ? 'island_inn' : k === 'lesson' ? 'bell_town' : 'chest_cape';
      window.draw(k, 'images/story-bg/bq3_bg_' + bg + '.jpg', text);
    }, [kind, line]);
    const end = async (n) => assert.equal(await p.evaluate(() => window.end), n);
    const check = async (name, shot = false) => {
      const issues = await p.evaluate(async () => {
        await Promise.all(Array.from(document.images).map((img) => img.decode()));
        const safe = (d) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mh-sa-'+d)) || 0;
        const rect = (s) => document.querySelector(s)?.getBoundingClientRect();
        const a = rect('.bqi-paper'), b = rect('.bqi-actions'), stage = rect('.bqi-stage'), problems = [];
        if (document.querySelector('[data-bq-stones]')) {
          const sea = rect('.bqi-sea'), tray = rect('.bqi-eight');
          if (sea.top + sea.height * 482 / 1254 < stage.top || sea.top + sea.height * 576 / 1254 > tray.top + 1) problems.push('石と箱の重なり');
          if (document.querySelector('[data-bq-stones]').dataset.bqStones !== String(document.querySelectorAll('[data-bq-lid][data-open]').length)) problems.push('石の数');
        }
        if (innerWidth > innerHeight && (a.top !== b.top || a.bottom !== b.bottom)) problems.push('紙とボタンの高さ');
        if (document.body.innerText.match(/リボン\s*[上下左右]|茎\s*[上下左右]/)) problems.push('向きの字');
        for (const el of document.querySelectorAll('button,.bqi-paper,.bqi-head,.bqi-box,.bqi-seat,.bqi-near,.bqi-wrap img')) {
          const box = el.getBoundingClientRect();
          if (box.x < -1 || box.y < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) problems.push(el.outerHTML.slice(0, 65) + ' 画面の外');
          if (el.tagName === 'BUTTON' && !el.disabled && (box.left < safe('left')-1 || box.right > innerWidth-safe('right')+1 || box.bottom > innerHeight-safe('bottom')+1)) problems.push('安全な範囲の外 '+el.innerText);
          if (el.closest('.bqi-stage') && (box.top < stage.top - 1 || box.bottom > stage.bottom + 1)) problems.push(el.className + ' 舞台の外');
          if (!el.closest('.bqi-stage') && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) problems.push(el.textContent + ' 枠の外');
          if (el.tagName === 'BUTTON' && !el.disabled && Math.min(box.width, box.height) < 44) problems.push('小さいボタン ' + box.width + 'x' + box.height);
        }
        return problems;
      });
      if (dir && shot) await p.screenshot({ path: path.join(dir, name + '.png') });
      assert.deepEqual(issues, [], name + ': ' + issues.join(', '));
    };
    for (const [width, height] of [[844, 390], [390, 844], [320, 568], [568, 320], [740, 360], [360, 740]]) {
      const key = width + 'x' + height + '-';
      await p.setViewportSize({ width, height });
      await draw('lesson'); await check(key + 'lesson', true);
      await tap('herb'); await tap('next'); await end(1);
      await draw('pack'); await check(key + 'pack', true);
      await tap('next'); await end(0);
      await tap('turn'); await check(key + 'turn');
      assert.match(await p.locator('.bqi-box').getAttribute('aria-label'), /リボンは上、茎は左/);
      await tap('herb'); await check(key + 'aligned', true);
      await tap('next'); await end(1);
      await draw('pack'); await tap('herb'); await tap('turn'); await tap('next'); await end(1);
      await draw('return'); await check(key + 'return', true);
      assert.equal(await p.locator('[data-bq-box-herb]').count(), 0);
      await tap('turn'); await tap('next'); await end(0); await tap('turn'); await tap('next'); await end(1);
      for (const kind of ['lesson', 'pack', 'return']) {
        await draw(kind); await tap('assist'); await tap('next'); await end(1);
      }
      await draw('cape'); await check(key + 'cape', true);
      for (let j = 1; j <= 8; j++) {
        if (j % 2) await tap('one'); else await p.locator('[data-bq-lid="' + j + '"]').tap();
        if (j === 4 || j >= 7) await p.waitForTimeout(360);
        await check(key + j, j === 4 || j >= 7); await end(0);
        assert.equal(await p.locator('[data-bq-lid][data-open]').count(), j);
      }
      assert.equal(await p.locator('[data-bq-lid] img[src*="uketsugi"]').count(), 7);
      assert.equal(await p.locator('[data-bq-lid="8"] img[src*="/30.webp"]').count(), 1);
      const rings = await p.evaluate(() => window.bells.slice());
      assert.equal(rings.length, 8); assert.equal(new Set(rings).size, 4);
      await tap('next'); await end(1);
      console.log('OK ' + key.slice(0, -1) + ' 手本・両順序の箱詰め・閉じた小箱・おまかせ・八つの箱・配置');
    }
    const turnDevice = async (width,height,left,right,top,bottom) => {
      await p.setViewportSize({width,height});
      await p.evaluate(([l,r,t,b])=>{
        const style=document.documentElement.style;
        for (const [name,v] of Object.entries({left:l,right:r,top:t,bottom:b})) style.setProperty('--mh-sa-'+name, v+'px');
      },[left,right,top,bottom]);
    };
    const tall=()=>turnDevice(390,844,0,0,47,34), wide=()=>turnDevice(844,390,47,47,0,21);
    await tall();await draw('pack');await tap('turn');await check('cutout-tall',true);
    await wide();await check('cutout-wide',true);
    assert.match(await p.locator('.bqi-box').getAttribute('aria-label'), /リボンは上、茎は左/);
    await tap('herb');await tap('next');await end(1);
    await draw('cape');await check('cutout-cape-wide',true);
    for(let i=1;i<=8;i++){
      if(i===4)await tall();
      if(i===6)await turnDevice(740,360,44,44,0,16);
      await p.locator('[data-bq-lid="'+i+'"]').tap();
      await check('rotate-'+i,i===7);
      assert.equal(await p.locator('[data-bq-lid][data-open]').count(),i);
    }
    await tap('next');await end(1);
    console.log('OK 切り欠き・下端の余白と途中の縦横回転で、向きと開けた数を保持');
    for (let i = 0; i < 8; i++) {
      await draw('cape');
      for (let j = 0; j < i; j++) await tap('one');
      await tap('all'); await p.waitForSelector('[data-bq-box-next]', { timeout: 5500 });
      assert.equal(await p.locator('[data-bq-stones="8"]').count(), 1);
      assert.equal(await p.evaluate(() => window.bells.length), 8); await tap('next'); await end(1);
    }
    assert.deepEqual(errors, []);
    console.log('OK 開封前と1〜7個の途中からの一括開封・8音');
  } finally { await b.close(); }
};
run().catch((e) => { console.error(e); process.exitCode = 1; });
