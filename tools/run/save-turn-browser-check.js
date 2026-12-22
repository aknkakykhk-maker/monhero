// 保存の順番待ち(25-storage.jsx の mhTurnLocked)が、足し引きを1つも取りこぼさないかを本物のブラウザで確かめる(2026-12-22)
//   使い方: node tools/run/save-turn-browser-check.js(20秒ほど)。外へはつながない。本物の部品を切り出して動かす
//   ① 順番待ちの中の足し算が全部残る ② 番号が保存に届かないときも、待つのをやめて進み、次からは待たない
//   ③ 番号の置き場所が使えなくても進む ④ 処理が失敗しても、次の順番が回ってくる ⑤ 番号はセーブデータ(mh_)に入れない
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/25-storage.jsx'), 'utf8');
const a = src.indexOf("const MH_TURN_MARK_KEY="), b = src.indexOf('// イベントPは通常イベント共通の恒久残高', a);
let fail = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail === '' ? '' : ` — ${detail}`}`); if (!ok) fail++; };
check('順番待ちの部品を切り出せる', a > 0 && b > a);
const PART = `const isStorageWriteBlocked=()=>false;\n${src.slice(a, b)}\nwindow.T={run:mhTurnLocked,mark:mhTurnMark,read:mhTurnRead,db:mhTurnDb,write:mhTurnWrite,key:MH_TURN_MARK_KEY};`;
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch (_) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end('<p>x</p>'); });
  await new Promise((r) => srv.listen(0, r));
  const url = `http://localhost:${srv.address().port}/`;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const ctx = await br.newContext();
    const open = async (part = PART) => { const p = await ctx.newPage(); await p.goto(url); await p.addScriptTag({ content: part }); return p; };
    const pages = [await open(), await open(), await open()];
    const N = 150;
    await Promise.all(pages.map((p) => p.evaluate(async (n) => { for (let i = 0; i < n; i++) await T.run('t', async () => { localStorage.setItem('n', String(Number(localStorage.getItem('n') || 0) + 1)); }); }, N)));
    await pages[0].waitForTimeout(1000);
    const got = Number(await pages[0].evaluate(() => localStorage.getItem('n')));
    check('① 順番待ちの中の足し算が全部残る', got === N * pages.length, `${got} / ${N * pages.length}`);
    const late = await pages[0].evaluate(async () => {
      localStorage.removeItem(T.key + 't'); const time = async () => { const t = Date.now(); const v = await T.run('t', async () => 7); return [v, Date.now() - t]; };
      return [await time(), await time()];
    });
    check('② 番号が届かなくても数秒で進み、次からは待たない', late[0][0] === 7 && late[0][1] < 4000 && late[1][0] === 7 && late[1][1] < 1000, JSON.stringify(late));
    const err = await pages[0].evaluate(async () => { let e = ''; try { await T.run('t', async () => { throw Error('x'); }); } catch (x) { e = x.message; } return [e, await T.run('t', async () => 'next')]; });
    check('④ 処理が失敗しても、次の順番が回ってくる', err[0] === 'x' && err[1] === 'next', JSON.stringify(err));
    const cut = await pages[0].evaluate(async () => { (await T.db()).close(); const first = await T.run('t', async () => 'ok'); const n0 = await T.read('t'); await T.run('t', async () => 0); const n1 = await T.read('t'); return [first, n0 !== null, n1 === n0 + 1]; });
    check('③ 番号の置き場所のつながりが切れても、次から開き直して守りが戻る', cut[0] === 'ok' && cut[1] && cut[2], JSON.stringify(cut));
    const keys = await pages[0].evaluate(() => Object.keys(localStorage).filter((k) => k !== 'n'));
    check('⑤ 番号は mh_ で始まる所に置かない', keys.length > 0 && keys.every((k) => !k.startsWith('mh_')), keys.join('・'));
    const no = await open('Object.defineProperty(window,"indexedDB",{value:{open(){throw Error("no")}}});' + PART);
    check('③ 番号の置き場所が使えなくても進む', (await no.evaluate(() => T.run('u', async () => 'ok'))) === 'ok');
  } catch (e) { check('検査が最後まで回る', false, String(e.message || e).slice(0, 300)); }
  await br.close(); srv.close();
  const app = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/60-app.jsx'), 'utf8');
  check('カードの売り場が、この順番待ちを通る', /const cardShopLocked = \(fn\) => mhTurnLocked\('mh_card_shop', fn\);/.test(app));
  console.log(fail ? `\n${fail}件 NG` : '\nすべてOK');
  process.exit(fail ? 1 : 0);
})();
