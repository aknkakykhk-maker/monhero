// 助手ライフの家(#11146): 前の家と新しい家で、端末の保存の全部の鍵を比べる(K=A)・1人の時の主ボタン(K=B)・7日のごほうびを最後まで受け取る(K=C)。
// life-now-house-check.js の「try { await Promise.all(opt('--sizes'」の行の前へ差し込み、写しの tools/assistant の下で K=A node … と回す
  const dump = (p) => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
  const diffOf = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]).map(k => `${k}: ${String(a[k]).slice(0, 110)} → ${String(b[k]).slice(0, 110)}`);
  const only = (process.env.K || 'A,B,C').split(',');
  try {
    if (only.includes('A')) {
      const [a, b] = await Promise.all([open('tate', false), open('tate', true)]); await a.waitForTimeout(4000); await b.waitForTimeout(1000);
      const d0 = await dump(a), d1 = await dump(b);
      console.log('★A 保存の鍵 前の家', Object.keys(d0).length, '新しい家', Object.keys(d1).length, '\n  違い:', diffOf(d0, d1).join('\n   ') || 'なし');
      await a.context().close(); await b.context().close();
    }
    if (only.includes('B')) {
      const p = await open('tate', true); await put(p, ['d', 15, { groups: [], solo: { atsu: { doing: 'idle', place: 'home', reason: 'distance' } } }]); await p.waitForTimeout(500);
      const go = p.locator('.lfn-go'); console.log('★B 距離をおいている1人: 主ボタン', JSON.stringify((await go.innerText()).split('\n')), '押せる', await go.isEnabled());
      await p.locator('[data-lfn-face="atsu"], [data-assistant-life-today-act="play"]').first().click(); await p.waitForTimeout(800);
      console.log('  部屋の札:', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('[data-assistant-life-room-sheet] button')].map(b => [b.innerText.replace(/\s+/g, ' ').slice(0, 40), b.disabled]).filter(x => /話/.test(x[0])))), JSON.stringify(await p.evaluate(() => (document.body.innerText.match(/いまは遠くにいて[^\n]*/) || [''])[0])));
      await p.locator('[data-assistant-life-roomview-close]').first().click(); await p.waitForTimeout(500);
      const b0 = await dump(p); await p.locator('.lfn-go').click(); await p.waitForTimeout(1500); await finishTalk(p); await p.waitForTimeout(800);
      console.log('  主ボタンを押した後の保存の違い:\n   ' + (diffOf(b0, await dump(p)).join('\n   ') || 'なし'));
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'dist.png') });
      await p.context().close();
    }
    if (only.includes('C')) for (const on of [false, true]) {
      const p = await open('tate', on); await put(p, STATES[0]);
      await p.evaluate(async () => { const S = ASSISTANT_LIFE_DAILY_STORE; await S.load(); S.state = { day: assistantLifePerkDay(), heard: [], days: Array.from({ length: 6 }, (_, i) => `2026-01-0${i + 1}`), claims: 0 }; if (S.subs) S.subs.forEach(f => f()); });
      const items = () => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('mh_owned_items') || '{}'); return o[ASSISTANT_LIFE_DAILY_ITEM] || 0; });
      const n0 = await items(); let mark = null;
      if (on) { await p.waitForTimeout(200); mark = await p.locator('[data-lfn-reward-mark]').count(); await p.locator('[data-lfn-reward-mark]').click(); } else { await p.evaluate(() => 0); await p.locator('[data-assistant-life-typed-daily] button').first().click(); }
      await p.waitForTimeout(400); await p.locator('[data-assistant-life-daily-go],[data-assistant-life-daily-listen]').first().click(); await p.waitForTimeout(500);
      for (let i = 0; i < 40 && await p.locator('[data-assistant-life-daily-scene]').count(); i++) { await p.evaluate(() => { const s = document.querySelector('[data-assistant-life-daily-scene]'); const r = s.querySelector('[data-assistant-life-daily-result]'); const e = s.querySelector('[data-assistant-life-daily-choice]') || (r ? (/ふれあい1回/.test(r.innerText) ? s.querySelector('[data-assistant-life-daily-scene-close]') : null) : s.querySelector('[data-assistant-life-daily-talk]')); if (e) e.click(); }); await p.waitForTimeout(250); }
      await p.waitForTimeout(800);
      const st = await p.evaluate(() => { const k = Object.keys(localStorage).find(x => { try { const v = JSON.parse(localStorage.getItem(x)); return v && Array.isArray(v.heard) && 'claims' in v; } catch { return false; } }); return [k, localStorage.getItem(k)]; });
      console.log(`★C ${on ? '新しい家' : '前の家'} 7日のごほうび: 印 ${mark}・品 ${n0} → ${await items()}・記録 ${JSON.stringify(st)}・印の残り ${await p.locator('[data-lfn-reward-mark]').count()}・エラー ${p.errs.join('/') || 'なし'}`);
      await p.context().close();
    }
  } catch (e) { console.log('途中で止まった', String(e.message).split('\n').slice(0, 3).join(' ')); } finally { await browser.close(); server.close(); } process.exit(0);
