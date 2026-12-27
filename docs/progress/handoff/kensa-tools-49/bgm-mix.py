# bgm-mix.py <写し>: 曲の頼み方を乱暴に混ぜる試しを、写しの tools/boot/zz-hold.js に作る(asset-storage-check.js の holdSide の中身だけを入れ替える)
#   回す: MINE=fuzz SEED=3 node tools/boot/zz-hold.js --part hold(約50秒)/ MINE=h1 … 代わりの曲のあと、また同じ画面へ来た時の長さを測る。終わったら写しから消す
import sys
p = sys.argv[1] + '/tools/boot/'; s = open(p + 'asset-storage-check.js').read()
a = s.index("    let A = next(), { was, now } = await begin(A), s, v;"); b = s.index("    await c17.close(); farMode = 'ok';\n  };\n  try {")
open(p + 'zz-hold.js', 'w').write(s[:a] + r"""    let s, v; const T1 = process.env.MINE || 'h1';
    if (T1 === 'h1') for (const from of [HOME, OLD]) {
      const A = next(); farMode = 'ok'; await page.evaluate(([k]) => { window.__mhTestStandInWaits = undefined; window.__mhTestBgmHoldMs = 600000; Audio_.setBgmVolume(50); return Audio_.playBGM(k); }, [from]); await until((x) => plays(x, from));
      farMode = '404'; await page.evaluate((k) => { void Audio_.playBGM(k); }, A); s = await until((x) => x.home); console.log('◆', from, '→ 読めない曲: 代わりの曲', J(s));
      await page.evaluate((k) => Audio_.playBGM(k), HOME); await wait(500); v = await see(); console.log('  ホームへ戻る', J(v));
      farMode = 'ok'; far.length = 0; await page.evaluate((k) => { void Audio_.playBGM(k); }, A); const t = Date.now(); s = await until((x) => plays(x, A), 45000); console.log('  電波が戻ってから、また同じ画面へ: 頼んだ曲が', plays(s, A) ? '鳴った' : '鳴らない', ((Date.now() - t) / 1000).toFixed(1) + '秒・置き場 ' + far.length, J(s));
    }
    else { // 乱暴に混ぜる
      let sd = +process.env.SEED || 1; const rnd = () => (sd = (sd * 1103515245 + 12345) >>> 0) / 2 ** 32, pick = (l) => l[Math.floor(rnd() * l.length)]; const T = Date.now(); let round = 0, bad = 0; const pool = songs.slice(0, 14);
      while (Date.now() - T < 48000) { round++; const log = [], ks = [OLD, HOME, pick(pool), pick(pool), 'monsuc_win']; farMode = 'ok'; await page.evaluate(() => { window.__mhTestStandInWaits = [400, 400, 400, 400, 400, 400, 400, 400, 400]; window.__mhTestBgmHoldMs = 500; Audio_.stopBGM(); Audio_.setBgmVolume(50); return Audio_.playBGM('original_battle'); });
        await page.evaluate(() => { window.__max = 0; window.__run = 0; window.__ov = []; clearInterval(window.__w); window.__w = setInterval(() => { const e = window.__see(), n = e.on.length; if (n > 1) { window.__run++; if (window.__ov.length < 3) window.__ov.push(JSON.stringify([window.__step, e])); } else window.__run = 0; if (n > 1 && window.__run >= 4 && n > window.__max) window.__max = n; }, 15); }); let vol = 50, want = OLD, hid = false, prev = false, muted = false;
        for (let i = 0; i < 9; i++) { farMode = pick(['gate', 'gate', 'ok', '404']); if (rnd() < 0.35) openGate(); const x = rnd(), k = pick(ks); await page.evaluate((q) => { window.__step = q; }, i);
          if (x < 0.38) { log.push('play ' + k); want = k; prev = false; await page.evaluate((q) => { void Audio_.playBGM(q); }, k); } else if (x < 0.5) { log.push('fade ' + k); want = k; await page.evaluate((q) => { void Audio_.fadeToBGM(q, 300); }, k); }
          else if (x < 0.56) { log.push('fadeOut'); want = null; await page.evaluate(() => { void Audio_.fadeOutBGM(300); }); } else if (x < 0.64) { log.push('hold:false ' + k); want = k; await page.evaluate((q) => { void Audio_.playBGM(q, { hold: false }); }, k); }
          else if (x < 0.72) { log.push('音量'); vol = 30 + Math.floor(rnd() * 40); await page.evaluate((q) => Audio_.setBgmVolume(q), vol); } else if (x < 0.77) { log.push('消音→戻す'); await page.evaluate(() => Audio_.setBgmVolume(0)); await wait(60); vol = 50; await page.evaluate(() => Audio_.setBgmVolume(50)); }
          else if (x < 0.86) { log.push('裏へ→戻る'); await page.evaluate(() => Audio_.setPageHidden(true)); await wait(80); const h = await see(); if (h.on.length) { bad++; console.log('★裏で鳴る', J(h), log.join(',')); } await page.evaluate(() => Audio_.setPageHidden(false)); } else if (x < 0.92) { log.push('ジングル'); await page.evaluate(() => { void Audio_.playJingle('victory'); }); }
          else { log.push('試聴→やめる'); farMode = 'ok'; await page.evaluate(() => { void Audio_.previewBGM('original_battle'); }); await wait(150); await page.evaluate(() => Audio_.stopPreview(true)); }
          await wait(pick([10, 60, 150, 320, 600])); }
        farMode = 'ok'; openGate(); const ok = (y) => (want === null ? y.on.length === 0 && y.want === null : want === 'monsuc_win' ? y.want === want && y.on.length <= 1 && (y.on.length === 0 || !y.hold) : plays(y, want) && y.gain > 0); s = await until(ok, 14000); const max = await page.evaluate(() => window.__max); await wait(1000); const g1 = (await see()).gain; await page.evaluate((q) => Audio_.setBgmVolume(q), vol); await wait(60); const g2 = (await see()).gain; if (want && want !== 'monsuc_win' && Math.abs(g1 - g2) > 0.003) { bad++; console.log('★音量が違う', g1, g2, vol, want, log.join(' / ')); }
        if (!ok(s) || max > 1) { bad++; console.log('★', max > 1 ? `重なった(${max})` : '頼んだ曲にならない', want, J(s), log.join(' / '), max > 1 ? await page.evaluate(() => window.__ov.join(' ')) : ''); } }
      console.log('回数', round, 'おかしい', bad); }
""" + s[b:])
