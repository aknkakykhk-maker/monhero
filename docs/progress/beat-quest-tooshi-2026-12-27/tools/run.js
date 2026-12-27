#!/usr/bin/env node
// 話を続けて進める台本: node run.js <名前> <この話まで> <わざと落とす割合> [read(お話を全部撮る)|skip] [戦利品の番号]
// 画面を見て「次に押す物」を本物のタップで押す。入口の近道・保存の書き換えはしない。記録は run/<名前>/run.log
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const [,, name, until = '10', miss = '0.15', mode = 'read', drop = '0'] = process.argv; const D = path.join(__dirname, 'run', name);
const port = () => Number(fs.readFileSync(path.join(__dirname, 'run', `${name}.port`), 'utf8'));
const T = (...a) => new Promise((ok, ng) => { const r = http.request({ port: port(), host: '127.0.0.1', method: 'POST', path: '/' }, (s) => { let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => ok(b)); }); r.on('error', ng); r.end(JSON.stringify(a.map(String))); });
const log = (s) => { fs.appendFileSync(path.join(D, 'run.log'), `${s}\n`); console.log(s); };
const S = `(()=>{const V=(q)=>[...document.querySelectorAll(q)].filter(e=>{const r=e.getBoundingClientRect();return r.width>2&&r.height>2&&getComputedStyle(e).visibility!=='hidden'});const o={};o.cleared=(JSON.parse(localStorage.getItem('mh_beat_quest_story_v2')||'{}').cleared||[]).length;for(const [k,q] of Object.entries({play:'[data-rhythm-play-area]',story:'[data-event-story]',starter:'[data-beat-quest-starter]',look:'[data-beat-quest-look-skip]',res:'[data-beat-quest-run-result]',lose:'[data-beat-quest-run-result=lose]',skip:'[data-beat-quest-result-skip]',drops:'[data-beat-quest-result-drop]:not([disabled])',sure:'[data-beat-quest-drop-confirm]',close:'[data-beat-quest-close]',battle:'[data-beat-quest-battle]',map:'[data-beat-quest-map-go]',gear:'[data-beat-quest-gear]',hub:'[data-beat-quest-story-open]',rec:'[data-beat-quest-story-equip-apply]'}))o[k]=V(q).length;o.ok=(V('button').find(b=>{if(!/^(分かった|確認|閉じる|OK|次へ|とじる)$/.test(b.innerText.trim()))return false;const r=b.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return x&&b.contains(x)})||{}).innerText||'';o.coach=(V('[data-beat-quest-coach]')[0]||{}).innerText||'';return JSON.stringify(o)})()`;
(async () => {
  let k = 0, idle = 0, last = ''; const t0 = Date.now(), seen = new Set(); const pic = async (n) => { k += 1; const f = `r${String(k).padStart(3, '0')}-${n}`; await T('shot', f); return f; };
  for (let i = 0; i < 900; i++) {
    let s; try { s = JSON.parse(await T('ev', S)); } catch (e) { await new Promise((r) => setTimeout(r, 500)); continue; }
    const key = JSON.stringify([s.story, s.map, s.res, s.battle, s.gear, s.look, s.ok]); idle = key === last ? idle + 1 : 0; last = key; const ep = s.cleared + 1;
    if (idle > 25) { log(`★止まった ${JSON.stringify(s)} [${await pic('stuck')}]\n${await T('look')}`); break; }
    if (s.coach && !seen.has(s.coach)) { seen.add(s.coach); await T('wait', 400); log(`案内: ${s.coach.replace(/\s+/g, ' ')} [${await pic('coach')}]`); }
    if (s.story) { const p = `ep${ep}-${s.cleared}${Date.now() % 10000}`; const r = mode === 'skip' ? await T('tap', '^(スキップ|閉じる)$') : await T('story', p, 40, 120); log(`[第${ep}話 お話 ${Math.round((Date.now() - t0) / 1000)}s ${p}]\n${r}`); await T('wait', 600); continue; }
    if (s.look) { log(`名前・色 [${await pic('look')}]`); await T('sel', '[data-beat-quest-look-skip]', '--', 'wait', 900); continue; }
    if (s.play || (s.battle && !s.res)) { const r = await T('go', `ep${ep}`, 45, miss, '[data-beat-quest-look-skip]', drop, process.env.EX || '0'); log(r); if (/戦いの外|\(時間\)/.test(r) === false) await T('wait', 500); continue; }
    if (s.sure) { log(`戦利品の詳細 [${await pic('sure')}]`); await T('sel', '[data-beat-quest-drop-confirm]', '--', 'wait', 1300); continue; }
    if (s.res && s.lose) { log(`★負けた [${await pic('lose')}]\n${await T('text', '[data-beat-quest-run-result]')}\n${await T('look')}`); break; }
    if (s.res && s.ok) { log(`窓 [${await pic('window')}] ${(await T('text', 'body')).slice(-260)}`); await T('tap', `^${s.ok}$`, '--', 'wait', 800); continue; }
    if (s.res && s.drops) { await T('wait', 2600); log(`話の結果 [${await pic('result')}] ${await T('text', '[data-beat-quest-run-result]')}`); await T('sel', '[data-beat-quest-result-drop]:not([disabled])', drop, '--', 'wait', 700); continue; }
    if (s.res && s.close) { log(`結果の終わり [${await pic('resultend')}]\n${await T('clip')}`); await T('sel', '[data-beat-quest-close]', '--', 'wait', 1500); continue; }
    if (s.ok) { log(`窓 [${await pic('window')}] ${(await T('text', 'body')).slice(-300)}`); await T('tap', `^${s.ok}$`, '--', 'wait', 800); continue; }
    if (s.map) { await T('wait', 600); log(`== 地図 クリア${s.cleared} ${Math.round((Date.now() - t0) / 1000)}s [${await pic(`map${s.cleared}`)}] ${await T('text', '[data-beat-quest-map-card]')}\n${await T('errs')}`); await T('save', `after${s.cleared}.json`); if (s.cleared >= +until) { log('ここまで'); break; } await T('sel', '[data-beat-quest-map-go]', '--', 'wait', 1500); continue; }
    if (s.gear) { log(`装備の画面 [${await pic('gear')}]`); await T('tap', 'クエストへ', '--', 'wait', 1000); continue; }
    await T('wait', 500);
  }
  log(`終わり ${Math.round((Date.now() - t0) / 1000)}s`);
})();
