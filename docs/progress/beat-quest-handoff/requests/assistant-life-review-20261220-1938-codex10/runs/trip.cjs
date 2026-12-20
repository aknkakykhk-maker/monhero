'use strict';
// 助手ライフの通し点検に幅320を足す。初めて、毎日の手順は同じ。
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.resolve('tools/assistant/life-walkthrough.js');
let src=fs.readFileSync(file,'utf8');
const edit=(from,to)=>{assert.equal(src.split(from).length,2,from);src=src.replace(from,to)};
edit('const VIEWS = [',"const VIEWS = [{ id: 'small', name: '小', w: 320, h: 568 }, ");
edit('const fixed = new Date(now.getTime() - 9 * 3600000);',"const fixed = new Date('2026-12-20T15:00:00+09:00');");
edit('const ctx = await browser.newContext({ viewport:',"const ctx = await browser.newContext({ locale: 'ja-JP', timezoneId: 'Asia/Tokyo', hasTouch:true,isMobile:true,serviceWorkers:'block',viewport:");
edit('const page = await ctx.newPage();',`const page = await ctx.newPage();
    await page.route(/^https?:\\/\\/(?!localhost:|127\\.0\\.0\\.1:)/,r=>r.fulfill({contentType:'application/json',body:'[]'}));`);
const m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src,file);
