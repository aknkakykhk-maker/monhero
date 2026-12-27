// 代わりの曲から戻る直し(#11144)を、下げている途中に操作を重ねて数える中身。asset-storage-check.js へ差し込んで使う(standin-mk.py)
    const run = async (name, act, id = A, ms = 5000) => {
      farMode = '404'; await page.evaluate(() => { Audio_.setBgmVolume(50); }); await ask('original_battle', OFF); const s0 = await ask(id, [400, 400, 400, 400, 400, 400]); farMode = 'ok';
      const r = await page.evaluate(async ([k, src, ms]) => {
        const g = () => Audio_.novelOutLevels().node.bgm, full = g(), t0 = performance.now(), zz = (n) => new Promise((r) => setTimeout(r, n));
        while (performance.now() - t0 < 12000 && !(window.__snd.now().home && g() < full * 0.75)) await zz(5);
        const at = { home: window.__snd.now().home, g: +g().toFixed(3), full: +full.toFixed(3), t: Math.round(performance.now() - t0) };
        const f = (0, eval)('(' + src + ')'); const p = f(k, zz);
        const t1 = performance.now(), seen = []; let max = 0, last = '', quiet = 0, prev = performance.now();
        while (performance.now() - t1 < ms) { const n = window.__snd.now(), gg = g(); if (n.on.length > max) max = n.on.length; const nowT = performance.now();
          if (n.on.length && gg < 0.01) quiet += nowT - prev; prev = nowT;
          const st = `${n.kind || '-'}${n.home ? '(代)' : ''}:${n.key || '-'}×${n.on.length}`; if (st !== last) { seen.push(`${Math.round(nowT - t1)}ms ${st}`); last = st; } await zz(20); }
        return { at, seen, max, quietMs: Math.round(quiet), endGain: +g().toFixed(3) };
      }, [id, act.toString(), ms]);
      console.log(`★${name} 前の代わり=${s0.home} ${JSON.stringify(r)}`);
      await page.evaluate(() => { try { Audio_.setPageHidden(false); Audio_.setBgmOnce(null); Audio_.stopPreview(false); } catch (e) {} });
    };
    const ACTS = {
      '何もしない': () => {},
      '音量を変える': () => { Audio_.setBgmVolume(60); },
      '同じ曲を頼み直す': (k) => { Audio_.playBGM(k); },
      '別の曲へ下げて移り、すぐ戻る': async (k, zz) => { Audio_.fadeToBGM('original_battle', 800); await zz(150); Audio_.playBGM(k); },
      '別の曲へ下げて移る': () => { Audio_.fadeToBGM('original_battle', 800); },
      '別の曲へ移る': () => { Audio_.playBGM('original_battle'); },
      '裏へ回って戻る': async (k, zz) => { Audio_.setPageHidden(true); await zz(1200); Audio_.setPageHidden(false); },
      '出口の作り直し': () => { Audio_.repair(); },
      '試聴を始めてやめる': async (k, zz) => { Audio_.previewBGM('original_battle'); await zz(2000); Audio_.stopPreview(true); },
      '下げて止める': () => { Audio_.fadeOutBGM(1200); },
      '勝利のジングル': () => { Audio_.playJingle('victory'); },
      '1回だけ流す曲にして頼む': (k) => { Audio_.setBgmOnce(k, {}); Audio_.playBGM(k); },
      '音を切って入れる': async (k, zz) => { Audio_.setEnabled(false); await zz(1000); Audio_.setEnabled(true); },
    };
    const only = (process.env.ONLY || '').split(',').filter(Boolean);
    let i = 0; for (const [n, f] of Object.entries(ACTS)) { if (only.length && !only.includes(String(i))) { i++; continue; } await run(`${i} ${n}`, f, ids[5 + (i % 6)], n.includes('ジングル') ? 13000 : 4500); i++; }
    console.log('エラー', errors.length, errors.slice(0, 3));
