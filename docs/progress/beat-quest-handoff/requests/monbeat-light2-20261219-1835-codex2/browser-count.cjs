// Run in the main repo root after applying count.patch. Serve both variants from memory only.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = process.cwd();
const pw = require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const mod = require(path.resolve(process.env.COUNT_TOOL || 'tools/mode/rhythm-count-table.js'));
const source = fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const html = fs.readFileSync('monster-hero/index.html','utf8').replace(/\n<script id="mh-rhythm-counts">[\s\S]*?<\/script>/,'');
const updated = mod.render(html,source)
  .replace('<script id="mh-rhythm-counts">','<script id="mh-rhythm-counts">window.__prime=performance.now();')
  .replace('/* 件数の先読みは任意 */}', '/* 件数の先読みは任意 */}window.__prime=performance.now()-window.__prime;');
const count = 'z.build(...z.parts.map(()=>mhLazyNotesZero)).length';
assert.equal(source.split(count).length,2);
const instrumented = source.replace(count,'(()=>{const t=performance.now();const n='+count+';window.__calls++;window.__ms+=performance.now()-t;return n})()');
const seed = fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}','"toriko"');
async function run(engine) {
  const wk=engine==='webkit';
  const b=await pw[engine].launch(wk?{executablePath:process.env.WK}:{executablePath:process.env.CHROME||'/usr/bin/chromium'});
  try{
    for (const table of [false,true]) {
      const ctx=await b.newContext({...pw.devices[wk?'iPhone 13':'Pixel 5'],viewport:wk?{width:390,height:844}:{width:360,height:740},deviceScaleFactor:wk?3:2,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
      const sb=require(path.resolve('tools/playbot/lib/fake-supabase.js')).createFakeSupabase();
      await ctx.addInitScript(seed);
      await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true;window.__calls=window.__ms=window.__prime=0});
      const missing=new Set(),errors=[];
      await ctx.route('**/*',async r=>{
        const u=new URL(r.request().url());
        if(u.protocol==='blob:')return r.continue();
        if(u.hostname.endsWith('.supabase.co'))return sb.handle(r);
        if(u.origin!=='https://sky.test')return r.abort();
        const file=decodeURIComponent(u.pathname).slice(1),f=path.resolve(file);
        if(!f.startsWith(root+'/monster-hero/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){
          missing.add(file);return r.fulfill({status:404,body:''});
        }
        if(file==='monster-hero/index.html')return r.fulfill({body:table?updated:html,contentType:'text/html'});
        if(file==='monster-hero/data/rhythm-mode.js')return r.fulfill({body:instrumented,contentType:'application/javascript'});
        return r.fulfill({path:f});
      });
      const p=await ctx.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load'});
      await p.waitForFunction(()=>document.body.innerText.includes('TAP TO START'),null,{timeout:30000});
      const atTitle=await p.evaluate(()=>window.__calls);
      const press=sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:12000});
      await press('button:has-text("TAP TO START")'); await p.waitForTimeout(2200);
      await press('button[aria-label="トップ画面へ進む"]'); await p.waitForTimeout(2500);
      for(let i=0;i<12;i++){
        const closed=await p.evaluate(()=>{
          const a=[...document.querySelectorAll('button,summary')].find(x=>/^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$/.test(x.textContent.trim()));
          if(a&&!a.disabled){a.click();return true}return false;
        });
        if(!closed)break;
        await p.waitForTimeout(450);
      }
      await p.waitForFunction(()=>document.querySelector('[data-home-fac="rhythm"]'),null,{timeout:30000});
      const data=await p.evaluate(()=>({calls:window.__calls,ms:+window.__ms.toFixed(2),primeMs:+window.__prime.toFixed(2),built:mhLazyNotesStats().builds}));
      console.log(engine,b.version(),table?'table':'base',{atTitle,...data},'missing',missing.size,'errors',errors.length);
      assert.deepEqual(errors,[]);assert.equal(missing.size,0);
      assert.ok(table?data.calls<10:data.calls>600);
      await ctx.close();
    }
  }finally{await b.close()}
}
(async()=>{for(const engine of ['chromium','webkit'])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
