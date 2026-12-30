#!/usr/bin/env node
// 2026-12-30: 編成のカード・枠を選ぶ画面・効果詳細を、同じ育成を開始した芯の値と実ブラウザで突き合わせる。
// 端末は新規の検査専用。貸出の通信も合成の名簿・能力だけを返す。保存済みのプレイヤーのデータは使わない。
// SHOT_DIR を指定したときだけ縦390の編成・選択の止め絵を出す。
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.SHOT_DIR || '';
const { chromium } = require('playwright');
const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
const self = 'assist-num-test', ids = ['friend-low', 'friend-mid', 'friend-high'];
const stats = [[250, 249, 239, 170, 150, 100], [999, 500, 251, 100, 90, 80], [1400, 1100, 1000, 100, 90, 80]]
  .map(a => Object.fromEntries(['pow', 'wise', 'hit', 'life', 'eva', 'tough'].map((k, i) => [k, a[i]])));
const names = ['低', '中', '高'];
const rows = ids.map((id, i) => ({ owner_id: id, mon: { species: 'Tiger', name: '友' + names[i], stats: stats[i], assists: [] }, version: 1 }));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const round = s => [...s.matchAll(/\+\s*(\d+)\s*%/g)].map(m => Number(m[1]));
const readNums = async (p, selector) => { const loc = p.locator(selector); assert.equal(await loc.count(), 1, selector); return round(await loc.innerText()); };
const sameNums = (actual, expected, where) => { assert.deepEqual(actual, expected, where); console.log('OK: ' + where + ' ' + actual.join('/')); };
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'Content-Type': mime[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const executablePath = process.env.MSX_CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  let browser;
  try {
    browser = await chromium.launch({ executablePath, args: ['--mute-audio'] });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    page.setDefaultTimeout(12000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
    await page.addInitScript(id => { localStorage.setItem('mh_breeder_id_v1', JSON.stringify(id)); localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, scn: 1, prep: 1, team: 1, bring: 1 } })); }, self);
    await page.route('**/*', r => {
      const u = new URL(r.request().url());
      if (/\.(mp3|wav|m4a|ogg|webm|mp4|opus)$/i.test(u.pathname)) return r.abort();
      if (u.origin === origin) return r.continue();
      let data;
      if (r.request().method() === 'GET') {
        if (u.pathname.endsWith('/rest/v1/friend_links')) data = ids.map(id => ({ requester_id: self, target_id: id, status: 'accepted' }));
        if (u.pathname.endsWith('/rest/v1/breeder_profiles')) data = ids.map((id, i) => ({ breeder_id: id, user_name: '検査友' + names[i] }));
        if (u.pathname.endsWith('/rest/v1/monsuc_lend')) data = rows;
      }
      return data === undefined ? r.abort() : r.fulfill({status:200, contentType:'application/json', headers:{'access-control-allow-origin':'*'}, body:JSON.stringify(data)});
    });
    await page.goto(origin + '/monster-hero/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.getByRole('button', {name:'TAP TO START'}).click({ force:true, timeout: 1500 }).catch(() => {});
    await page.waitForFunction(() => typeof MsxStart === 'function' && typeof msxLoad === 'function', undefined, {timeout:90000});
    const expected = await page.evaluate(async ({ stats, names, rows, ids }) => {
      const loaded = await msxLoad(), SUC = loaded && loaded.SUC;
      if (!SUC) throw Error('育成の芯を読み込めない');
      await msxBetaLoad();
      for (const k of ['open','scn','prep','team','bring']) msxBetaMark(k);
      const mk = (kind, i) => ({ id: kind+i, species: 'Tiger', nick: (kind === 'box' ? '箱' : 'メ')+names[i], st: stats[i], raised:true, lv:20, loy:60, pop:30, techs:[], assists:[], colors:[] });
      const data = { box: { mons: stats.map((s,i) => mk('box',i)) }, assist: { mons: stats.map((s,i) => mk('memo',i)) }, unlocked:['Mocchi','Tiger','Suezo','Golem','Pixie','Undine'], meta: msxNormMeta({team:[...stats.map((s,i) => ({box:'box'+i})),...stats.map((s,i) => ({assist:'memo'+i}))]}) };
      const fit = msxBeta4Rel() ? {apt:SUC.aptTop3('Mocchi'), rankBeta:4} : msxBeta3Rel() ? {apt:SUC.aptTop3('Mocchi')} : null;
      const runFlags = msxBeta4Rel() ? {assistFit:true, rankBeta4:true, rankBeta3:true} : msxBeta3Rel() ? {assistFit:true, rankBeta3:true} : {};
      if (!fit || fit.rankBeta !== 4) throw Error('現在のβ4の試しで確かめる');
      const nums = m => m.top.map(k => Math.round(m.bonus[k]));
      const classify = raw => {
        const m=SUC.memberOf(raw, fit), unfit=SUC.memberOf(raw), actual=SUC.newRun({id:'assist-test',species:'Mocchi',team:[raw],...runFlags}).team[0];
        if (JSON.stringify(m)!==JSON.stringify(actual)) throw Error('編成の値と育成開始の値が違う');
        if (m.power!==unfit.power || m.rank!==unfit.rank || JSON.stringify(m.top)!==JSON.stringify(unfit.top)) throw Error('総合力・ランク・得意順が変わった');
        return { nums:nums(actual), old:nums(unfit), power:m.power, roundName:m.name, stats:m.stats };
      };
      const out = {};
      for (const k of ['box','memo']) for (const i of stats.keys()) out[k+i]=classify(msxTeamSrc(k==='box'?{box:'box'+i}:{assist:'memo'+i}, data.box, 'Mocchi', data.assist));
      out.base=classify(msxTeamSrc({base:'Suezo'}, data.box, 'Mocchi', data.assist));
      for (const [i,row] of rows.entries()) out[ids[i]]=classify(monsucLendMember({friendId:row.owner_id,name:'検査友'+names[i],lend:row.mon}, SUC));
      if (out.box2.nums.join()===out.box2.old.join()) throw Error('修正前と違う数字になる検査データではない');
      const original=JSON.stringify(data);
      const kit=msxKit(), cls='msx v3 '+msxLayout()+(msxPolOn()?' pol':'')+(kit?' kit kit-'+kit+(kit==='a'?'':' kit-w'):'');
      const el=Object.assign(document.createElement('div'),{className:cls,id:'assist-num-test'});
      el.setAttribute('data-msx-view','start'); if (msxKitWood('start',false)!==undefined) el.setAttribute('data-msx-wood','');
      if (kit) msxKitStyle(MSX_POL_CSS + MSX_KIT_CSS + MSX_KIT_ROOMS_CSS + MSX_KIT_LISTS_CSS + msxKitAidVars(), '');
      document.querySelectorAll('body > *').forEach(e=>{ if(!['SCRIPT','STYLE','LINK'].includes(e.tagName)) e.style.display='none'; });
      el.style.cssText='position:fixed;inset:0;z-index:99999999;display:flex;flex-direction:column;';
      document.body.appendChild(el); window.__numRoot=ReactDOM.createRoot(el);
      window.__numRoot.render(React.createElement(React.Fragment,null,React.createElement('style',null,MSX_CSS),React.createElement(MsxStart,{data,SUC,onCancel(){},onStart(cfg){window.__numRun=SUC.newRun({id:'assist-ui-start',...cfg,...runFlags});},bondLvOf:()=>1})));
      window.__numFixture={data,original,SUC,fit};
      return out;
    }, {stats,names,rows,ids});
    const scope = page.locator('#assist-num-test');
    await scope.locator('[data-msx-scenario-next]').click();
    await scope.locator('.v-ft button.go').click();
    await scope.locator('[data-msx-team6]').waitFor(); console.log('OK: 編成の実画面');
    const shot = async file => { if (OUT) { fs.mkdirSync(OUT,{recursive:true}); await page.screenshot({path:path.join(OUT,file)}); } };
    const pickSlot = async (i) => scope.locator('[data-msx-slot="'+i+'"]').click();
    const numbers = id => expected[id].nums;
    const checkOrder = async (selector, attr, chosen) => {
      const found = await scope.locator(selector).evaluateAll((a, attr) => a.map(e=>e.getAttribute(attr)),attr);
      const sorted=chosen.slice().sort((a,b)=>expected[b].power-expected[a].power);
      assert.deepEqual(found, sorted,'総合力順 '+selector);
    };
    const slots = [...stats.map((s,i) => 'box'+i),...stats.map((s,i) => 'memo'+i)];
    for (const [i,id] of slots.entries()) sameNums(await readNums(page,'#assist-num-test [data-msx-slot="'+i+'"]'),numbers(id),'編成 '+id);
    await shot('assist-num-team-390.png');
    for (const [i,id] of slots.entries()) {
      await pickSlot(i);
      await scope.locator('[data-msx-tp-tab="'+(i<3?'box':'memo')+'"]').click();
      sameNums(await readNums(page,'#assist-num-test [data-msx-tp-item="'+id+'"]'),numbers(id),'候補 '+id);
      await checkOrder('[data-msx-tp-item]','data-msx-tp-item',slots.slice(i<3?0:3,i<3?3:6));
      const card=scope.locator('[data-msx-tp-item="'+id+'"] .msx-tp-pw');
      assert.equal(Number((await card.innerText()).replace(/[^0-9]/g,'')),expected[id].power,'総合力 '+id);
      if (i===2) await shot('assist-num-pick-390.png');
      await scope.locator('[data-msx-tp-detail]').click();
      sameNums(await readNums(page,'#assist-num-test [data-msx-asd-up]'),numbers(id),'詳細 '+id);
      await scope.locator('[data-msx-asd-close]').click();
      await scope.locator('[data-msx-tp-back]').click();
    }
    // 効果一覧の「モンスターごと」も同じ値(この画面は既存の2能力表示)
    await scope.locator('[data-msx-team-effects-open]').click();
    await scope.locator('[data-msx-ef-view="mon"]').click();
    for (const [i,id] of slots.entries()) sameNums(await readNums(page,'#assist-num-test [data-msx-ef-mon="'+i+'"] .chips'),numbers(id).slice(0,2),'効果一覧 '+id);
    await scope.locator('[data-msx-effects-close]').click();
    await pickSlot(0); await scope.locator('[data-msx-tp-tab="base"]').click();
    sameNums(await readNums(page,'#assist-num-test [data-msx-tp-item="Suezo"]'),numbers('base'),'ベースモン候補');
    await scope.locator('[data-msx-tp-item="Suezo"]').click(); await scope.locator('[data-msx-tp-detail]').click();
    sameNums(await readNums(page,'#assist-num-test [data-msx-asd-up]'),numbers('base'),'ベースモン詳細');
    await scope.locator('[data-msx-asd-close]').click(); await scope.locator('[data-msx-tp-ok]').click();
    sameNums(await readNums(page,'#assist-num-test [data-msx-slot="0"]'),numbers('base'),'ベースモン編成');
    assert(Math.max(...Object.values(expected.base.stats))<=250,'ベースモンは種の初期能力から変えない');
    for (const id of ids) {
      await pickSlot(5);
      if (await scope.locator('[data-msx-team-pick]').count()) await scope.locator('[data-msx-tp-tab="friend"]').click();
      await scope.locator('[data-msx-fp-row="'+id+'"]').waitFor();
      await checkOrder('[data-msx-fp-row]','data-msx-fp-row',ids);
      await scope.locator('[data-msx-fp-row="'+id+'"]').click();
      await scope.locator('[data-msx-fp-detail]').click();
      sameNums(await readNums(page,'#assist-num-test [data-msx-asd-up]'),numbers(id),'フレンド詳細 '+id);
      await scope.locator('[data-msx-asd-close]').click(); await scope.locator('[data-msx-fp-ok]').click();
      sameNums(await readNums(page,'#assist-num-test [data-msx-slot="5"]'),numbers(id),'フレンド編成 '+id);
    }
    // 編成を実際の開始操作まで進める。画面が onStart に渡した編成を芯へ渡すだけで保存はしない。
    for (let step=1; step<=4; step++) await scope.locator('.v-ft button.go').click();
    await scope.getByRole('button',{name:/育成を始める/}).first().click();
    await page.waitForFunction(()=>!!window.__numRun);
    const started=await page.evaluate(()=>window.__numRun.team.map(m=>m.top.map(k=>Math.round(m.bonus[k]))));
    for (const [i,id] of ['base','box1','box2','memo0','memo1','friend-high'].entries()) sameNums(started[i],numbers(id),'実際の開始操作 '+id);
    const state = await page.evaluate(() => {
      const {data, original, SUC, fit}=window.__numFixture;
      const off=msxTeamAuto([],data.box.mons,data.assist.mons,SUC,data.box,'Mocchi',data.assist);
      const on=msxTeamAuto([],data.box.mons,data.assist.mons,{...SUC,memberOf:s=>SUC.memberOf(s,fit)},data.box,'Mocchi',data.assist);
      return {same:JSON.stringify(data)===original,auto:JSON.stringify(off)===JSON.stringify(on)};
    });
    assert(state.same,'元の所持データを変更していない'); assert(state.auto,'おまかせの順を変えない');
    assert.deepEqual(errors,[],'ブラウザエラー');
    console.log('OK: 総合力・ランク・おまかせ・元データ不変、ベースモンは初期値(250以下)。');
  } finally { if (browser) await browser.close(); server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
