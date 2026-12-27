// 窓6本目(#11152)の確かめ。写しの tools/ui へ zz-w6.js の名で置き、PART=A OUT=<写真の置き場> node tools/ui/zz-w6.js で回す。終わったら写しから消す
//   A 端末から消す / B 保存できない知らせ / C BGMの窓(超省エネ) / D EXの2度押し / E 選ぶEX(IDS=Undine,KenshiMocchi)。状態は window-look-shoot.js の名札 __S から直に替える
const { openPage } = require('./window-look-shoot'); const { SCENES } = require('../browser/visual-scenes');
const OUT = process.env.OUT, SZ = process.env.SZ || 'tate';
const log = (...a) => console.log(...a);
(async () => {
  const s = await openPage(require('playwright'), SZ), p = s.page; const shot = n => p.screenshot({ path: `${OUT}/${process.env.PART}-${n}-${SZ}.png` });
  const w = ms => p.waitForTimeout(ms);
  const nav = async g => { await p.evaluate(x => __S.gameState[1](x), g); await w(1200); };
  const dump = () => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
  const diff = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);
  const go = id => SCENES.find(x => x.id === id).go(s);
  try {
    if (process.env.PART === 'A') {
      await p.evaluate(async () => { localStorage.setItem('mh_asset_prefetch_v1', JSON.stringify({ enabled: true, auto: false, enabledChosen: true })); ASSET_CACHE.setAuto(false);
        const m = await (await fetch('asset-manifest.json')).json(); window.__m = m; });
      log('manifest', await p.evaluate(() => Object.keys(__m).join(',') + ' ' + JSON.stringify(Object.entries(__m.files || {})[0])), 'supported', await p.evaluate(() => ASSET_CACHE.supported));
      const packs = await p.evaluate(() => assetPacksShown().map(x => x.id)); log('まとまり', packs.join(','));
      // まとまりごとに少しだけ入れる: 本物のダウンロードを始めて、途中で取り消す
      for (const id of packs) { await p.evaluate(async id => { const q = ASSET_CACHE.download(id); await new Promise(r => setTimeout(r, 700)); ASSET_CACHE.cancel(); await Promise.race([q, new Promise(r => setTimeout(r, 6000))]); }, id); await w(400); }
      const have = () => p.evaluate(async () => { await ASSET_CACHE.refreshStatus(); const c = await caches.open('mh-assets-v1'); return { all: (await c.keys()).length, ...Object.fromEntries(Object.entries(ASSET_CACHE.status.packs).map(([k, v]) => [k, v.haveCount])) }; });
      await nav('SETTINGS'); await p.evaluate(() => __S.assetDownloadOpen[1](true)); await w(800);
      const h0 = await have(), d0 = await dump(); log('はじめ', JSON.stringify(h0)); const id = packs[1] || packs[0], btn = p.locator(`[data-asset-remove="${id}"]`);
      const sheet = () => p.evaluate(() => { const e = [...document.querySelectorAll('[role=dialog]')].filter(x => /消しますか/.test(x.innerText)); return e.map(x => x.innerText.replace(/\s+/g, ' ')); });
      let dlg = 0; p.on('dialog', d => { dlg++; d.dismiss(); });
      await btn.scrollIntoViewIfNeeded(); await btn.click(); await w(500); log('窓', JSON.stringify(await sheet())); await shot('ask');
      await p.locator('[role=dialog] button', { hasText: 'キャンセル' }).click(); await w(500); log('キャンセル', JSON.stringify(await have()), '窓', (await sheet()).length);
      await btn.click(); await w(500); await p.mouse.click(6, 6); await w(500); log('窓の外', JSON.stringify(await have()), '窓', (await sheet()).length);
      if ((await sheet()).length) await p.locator('[role=dialog] button', { hasText: 'キャンセル' }).click();
      await btn.click(); await w(1500); await p.evaluate(() => history.back()); await w(900); log('端末の戻る', JSON.stringify(await have()), '窓', (await sheet()).length, '画面', await p.locator('[data-asset-download-page]').count());
      await btn.click(); await w(500); await p.locator('[role=dialog] button', { hasText: /^消す$/ }).dblclick(); await w(1500); const h1 = await have(); log(`「${id}」を消す(2度押し)`, JSON.stringify(h1), '窓', (await sheet()).length); await shot('after');
      log('保存の違い', diff(d0, await dump()).join(' ') || 'なし', '/ ブラウザの確認', dlg, '/ ほかのまとまり', packs.filter(x => x !== id).every(x => h0[x] === h1[x]) ? '減っていない' : '減った');
    }
    if (process.env.PART === 'B') {
      let dlg = 0; p.on('dialog', d => { dlg++; d.dismiss(); });
      const block = on => p.evaluate(on => { if (!window.__osi) window.__osi = Storage.prototype.setItem; Storage.prototype.setItem = on ? function (k, v) { if (on.some(x => k.includes(x))) throw new DOMException('full', 'QuotaExceededError'); return __osi.call(this, k, v); } : __osi; }, on);
      const notice = () => p.evaluate(() => { const e = document.querySelector('[data-notice-sheet]'); if (!e) return null; const b = [...e.querySelectorAll('button')].pop(), r = b.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [e.innerText.replace(/\s+/g, ' '), '押せる', b.contains(t), t && t.closest('[data-storage-trouble]') ? '保存の知らせが重なる' : '']; });
      const step = async (name, key, act) => { const d0 = await dump(); await block([key]); await act(); await w(1500); const n = await notice(); await shot(name); await block(null); const d1 = await dump(); log(name, JSON.stringify(n), '画面', await p.evaluate(() => __S.gameState[0]), '保存の違い', diff(d0, d1).join(' ') || 'なし');
        const x = p.locator('[data-storage-trouble] [aria-label="この知らせを閉じる"]'); if (await x.count()) { log('  赤い保存の知らせも出ている'); await x.click(); await w(200); } await p.locator('[data-notice-sheet] button').last().click(); await w(300); log('  閉じた後の窓', await p.locator('[data-notice-sheet]').count()); };
      await nav('AUTO_SETTINGS'); log('AUTO設定', await p.locator('button', { hasText: /^決定$/ }).count());
      await step('auto', 'auto_settings', () => p.locator('button', { hasText: /^決定$/ }).last().click());
      await p.locator('button', { hasText: 'この内容を全マスモンに一括適用' }).click(); await w(500);
      await step('bulk', 'mh_masu_mons', async () => { await p.locator('[role=dialog] button').last().click(); });
      await nav('HOME'); await p.evaluate(() => __S.masuMonDetail[1](__S.masuMons[0][0])); await w(900); const sel = p.locator('[data-auto-repeat-breakthrough-setting] select');
      await sel.scrollIntoViewIfNeeded(); const v0 = await sel.inputValue();
      await step('detail', 'mh_masu_mons', () => sel.selectOption(v0 === 'follow' ? 'off' : 'follow')); log('  選びは元のまま', v0, await sel.inputValue());
      log('ブラウザの窓', dlg);
    }
    if (process.env.PART === 'C') {
      await go('battle-play'); await w(800);
      for (const [n, set] of [['ふつう', {}], ['AUTO', { autoBattle: true }], ['超省エネ', { autoBattle: true, ultraEcoSession: true }]]) {
        await p.evaluate(o => { for (const k in o) { if (!__S[k]) throw new Error('無い ' + k); __S[k][1](o[k]); } }, set); await w(500);
        await p.evaluate(() => __S.showAutoBgmPicker[1](true)); await w(700);
        const r = await p.evaluate(() => { const e = document.querySelector('[data-auto-bgm-picker]'); if (!e) return null; const hit = b => { const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!t && (b.contains(t) || t.contains(b)); }; return { 画面: __S.gameState[0], 暗幕: !!document.querySelector('[data-ultra-eco-session-dimmer]'), 閉じる: hit([...e.querySelectorAll('.mh-msheet-ft button')].pop()), 選ぶ: hit(e.querySelector('select')), 音量: [...e.querySelectorAll('[role=slider],.mhs-volume button')].map(hit), 字: e.innerText.replace(/\s+/g, ' ').slice(0, 90) }; });
        await shot(n); const v0 = await p.evaluate(() => localStorage.getItem('mh_bgm_volume')); const up = p.locator('[data-auto-bgm-picker] [aria-label="BGMの音量を上げる"]'); if (await up.count()) await up.click(); await w(300);
        const o = await p.evaluate(() => { const q = document.querySelector('[data-auto-bgm-picker] select'); return q.options[2].value; }); await p.locator('[data-auto-bgm-picker] select').selectOption(o); await w(300);
        const cls = await p.evaluate(() => [__S.autoBgmOverride[0], document.querySelector('[data-auto-bgm-picker] select').value]);
        await p.locator('[data-auto-bgm-picker] .mh-msheet-ft button').last().click(); await w(400);
        log(n, JSON.stringify(r), '音量', v0, '→', await p.evaluate(() => localStorage.getItem('mh_bgm_volume')), '曲', cls.join('/'), '閉じた', (await p.locator('[data-auto-bgm-picker]').count()) === 0);
        await p.evaluate(() => __S.showAutoBgmPicker[1](true)); await w(500); await p.mouse.click(200, 8); await w(400); log('  窓の外で閉じる', (await p.locator('[data-auto-bgm-picker]').count()) === 0);
      }
    }
    if (process.env.PART === 'D') {
      await go('tactics-play'); await w(1000);
      for (let i = 0; i < 4; i++) {
        await p.evaluate(i => __S.exPanelSlot[1](i), i); await w(600); if (!await p.locator('[data-tactics-ex-panel]').count()) { log(i, '開かない'); continue; }
        const t = q => p.locator(q).innerText().then(x => x.replace(/\s+/g, ' ')).catch(() => null);
        const u0 = await t('[data-tactics-ex-uses]'), nm = await t('[data-tactics-ex-name]'), use = p.locator('[data-tactics-ex-use]'); const en = await use.isEnabled(); await shot('ex' + i);
        if (!en) { log(i, nm, u0, '使えない', await t('[data-tactics-ex-why]')); await p.locator('[data-tactics-ex-close]').click(); await w(300); continue; }
        await use.dblclick(); await w(900); let ch = await p.locator('[data-tactics-ex-choices]').count(); let how = '2度押し';
        if (!ch && await p.locator('[data-tactics-ex-panel]').count()) { how = '2度目が「戻る」に当たった'; await use.click(); await w(500); ch = await p.locator('[data-tactics-ex-choices]').count(); }
        if (ch) { await shot('ex' + i + '-choice'); const c = p.locator('[data-tactics-ex-choices] button:enabled').first(); await c.dblclick(); await w(900); }
        const open = await p.locator('[data-tactics-ex-panel]').count(); await p.evaluate(i => __S.exPanelSlot[1](i), i); await w(600); log(i, nm, how, ch ? '選ぶ' : '', '使う前', u0, '後', await t('[data-tactics-ex-uses]'), '押した後の窓', open, '状態', await t('[data-tactics-ex-state-pill]'), await t('[data-tactics-ex-why]')); await shot('ex' + i + '-after'); await p.locator('[data-tactics-ex-close]').click().catch(() => {}); await w(300);
      }
    }
    if (process.env.PART === 'E') {
      await go('tactics-play'); await w(800);
      const all = (process.env.IDS||'').split(',');
      const seen = [];
      for (const id of all) {
        await p.evaluate(id => { __S.exPanelSlot[1](null); __S.slots[1](v => v.map((m, i) => i === 0 ? { ...m, ...ALL_PLAYER_MONSTERS[id], id } : m)); }, id); await w(120); await p.evaluate(() => __S.exPanelSlot[1](0)); await w(200);
        const use = p.locator('[data-tactics-ex-use]'); if (!await use.count() || !await use.isEnabled()) continue;
        await use.click(); await w(200); if (!await p.locator('[data-tactics-ex-choices]').count()) { const u = 1; await p.evaluate(() => 0); seen.push(id + ':すぐ'); if (seen.filter(x => /すぐ/.test(x)).length > 1) { } await p.evaluate(() => __S.exPanelSlot[1](null)); continue; }
        await shot('choice-' + id); await w(900); await p.locator('[data-tactics-ex-choice-back]').click(); await w(200); const back = await p.locator('[data-tactics-ex-use]').count();
        await use.dblclick(); await w(300); const afterDbl = await p.locator('[data-tactics-ex-choices]').count(); if (!afterDbl) { await use.click(); await w(200); }
        const u0 = await p.evaluate(() => JSON.stringify(__S.tacticsExState ? __S.tacticsExState[0] : null).length);
        await p.locator('[data-tactics-ex-choices] button:enabled').first().dblclick(); await w(500); const closed = !await p.locator('[data-tactics-ex-panel]').count(); await p.evaluate(() => __S.exPanelSlot[1](0)); await w(200);
        log(id, '戻るで最初へ', back, '/ 使用の2度押しの後に選ぶ所', afterDbl, '/ 選んで閉じた', closed, '/', (await p.locator('[data-tactics-ex-uses]').innerText().catch(() => '')).replace(/\s+/g, ' ')); seen.push(id);
      }
      log('見た', seen.join(' '));
    }
  } catch (e) { log('途中で止まった', String(e.message).split('\n').slice(0, 3).join(' ')); await shot('stop').catch(() => {}); }
  log('ページのエラー', s.errs.join(' / ') || 'なし'); await s.close(); process.exit(0);
})();
