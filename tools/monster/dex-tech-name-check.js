#!/usr/bin/env node
// 図鑑の技の画面(モンヒロサクセス)で、全部の子・全部の技の名前が言葉の途中で折れないか(2026-12-25 社長「文字列がずれてる」=「ブラック・チェ/イン」)。
//   node tools/monster/dex-tech-name-check.js      (約40秒。幅 320・375・390・430・440・横568・横844 を同時に測る)
//   見る物: ①列の名前・下の名前・覚え方が枠からはみ出さない ②名前がかたまりの途中で2行に分かれない ③下の説明の位置が、技を替えても動かない ④名前は絵の真ん中・縦画面では絵と名前の真ん中が、上の間合いのボタン4つの真ん中とそろう(2026-12-25 窓口。左そろえから変更)
//   iPhone の字は検査機より幅が広い事があるので、字を 8% 広げても同じ事を見る。長いカタカナ(8字から)が切れ目なしで残っていたら、DEX_MONSUC_WORDS に足す
'use strict'; const path = require('path'), ROOT = process.env.MH_ROOT || path.resolve(__dirname, '../..'), lib = require('../battle/lib/tactics-battle-page');
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
(async () => {
  const P = Number(process.env.PORT) || 8951, server = await lib.serve(ROOT, P), br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errors = [];
  try {
    await Promise.all([[320, 568], [375, 667], [390, 844], [430, 932], [440, 956], [568, 320], [844, 390]].map(async ([w, h], i) => {
      const pg = await (await br.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })).newPage(); pg.on('pageerror', (e) => errors.push(e.message.slice(0, 160))); await pg.route(/supabase\.co|cdnjs|googleapis/, (r) => r.abort());
      await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof DexMonsucTechs === 'function' && typeof ALL_PLAYER_MONSTERS === 'object', null, { timeout: 90000 });
      const r = await pg.evaluate(async () => { /* eslint-disable no-undef */
        document.querySelector('#root').style.display = 'none'; const host = document.createElement('div'); host.id = 'walk'; host.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0b1020'; document.body.append(host); const rt = ReactDOM.createRoot(host), q = (s) => [...host.querySelectorAll(s)];
        const wide = document.createElement('style'); wide.textContent = '#walk .dxm-tiles small{letter-spacing:.04em!important}#walk .dxm-tiles small.tight{letter-spacing:0!important}#walk .dxm-name{letter-spacing:.08em}'; const out = { n: 0, cut: [], over: [], jump: [], line: [], long: [] };
        const until = async (f) => { for (let k = 0; k < 400 && !f(); k++) await new Promise((ok) => setTimeout(ok, 10)); return f(); }, flush = (f) => ReactDOM.flushSync(f);
        for (const sp of dexMonsterList().map((m) => m.id).filter(dexMonsucHas)) {
          flush(() => rt.render(React.createElement(MonsterAttackPreviewScreen, { key: sp, dexMonsterId: sp, dexAttackPreview: null, unlockedMonsterIds: [sp], masuMons: [], dexColorKey: null, onMissing() {}, onBackToDetail() {}, onStopPreview() {}, onPlayPreview() {} })));
          flush(() => q('.dxm-seg button').find((b) => b.textContent.includes('サクセス')).click()); await until(() => q('[data-dex-monsuc-tech]').length);
          for (const x of [0, 1]) { if (x) document.head.append(wide); else wide.remove();
            const tops = new Map(), tag = x ? '字8%増し ' : '';
            for (const d of q('[data-dex-monsuc-dist]')) { if (d.disabled) continue; flush(() => d.click()); const box = q('.dxm-tiles')[0].getBoundingClientRect(), mid = (e) => { const c = e.getBoundingClientRect(); return (c.left + c.right) / 2; }, bs = q('[data-dex-monsuc-dist]'); q('[data-dex-monsuc-tech]').forEach((b, i) => { const p = mid(b.querySelector('.dxm-pic')), g = document.createRange(); g.selectNodeContents(b.querySelector('small')); for (const c of g.getClientRects()) if (c.width && Math.min(...[...g.getClientRects()].map((z) => z.left)) + Math.max(...[...g.getClientRects()].map((z) => z.right)) - 2 * p > 4) { out.line.push(`${tag}${sp} 名前 ${b.textContent}`); break; } if (innerHeight > innerWidth && i < 4 && Math.abs(p - mid(bs[i])) > 1) out.line.push(`${sp} ${i + 1}番目 ${(p - mid(bs[i])).toFixed(1)}px`); });
              for (const b of q('[data-dex-monsuc-tech]')) { if (!x) out.n++; flush(() => b.click());
                for (const [s, lim] of [[b.querySelector('small'), b.getBoundingClientRect().right + 2.5], [q('.dxm-name')[0], Math.min(q('.dxm-head>b')[0].getBoundingClientRect().left, innerWidth)]]) { const t = `${tag}${sp} ${s.textContent}`, ws = [...s.querySelectorAll('.dxm-w')]; if (ws.map((e) => e.textContent).join('') !== s.textContent) out.cut.push(`${t} かたまりの外に字がある`);
                  for (const e of ws) { const rg = document.createRange(); rg.selectNodeContents(e); if (new Set([...rg.getClientRects()].map((c) => Math.round(c.top))).size > 1) out.cut.push(t); if (e.getBoundingClientRect().right > lim || (s.tagName === 'SMALL' && e.getBoundingClientRect().left < b.getBoundingClientRect().left - 2.5)) out.over.push(t); if (!x && /^[ァ-ヿ]{8,}/.test(e.textContent)) out.long.push(`${sp} ${e.textContent}`); } }
                const c = q('.dxm-card')[0].getBoundingClientRect(); const y = Math.round(c.top * 10) / 10; /* 0.1px まで見る: 0.3px のずれが、機械によって1px に見えたり見えなかったりした(2026-12-25) */ if (!tops.has(y)) tops.set(y, b.textContent); if ([...q('.dxm-learn span')].some((e) => e.getBoundingClientRect().right > innerWidth)) out.over.push(`${tag}${sp} 覚え方 ${b.textContent}`); if (box.right > innerWidth) out.over.push(`${sp} 列`); } }
            if (tops.size > 1) out.jump.push(`${tag}${sp} ${[...tops].map(([y, t]) => `${y}(${t})`).join('→')}`); }
          wide.remove(); }
        if (q('[data-dex-foe-open]').length) out.over.push('舞台が出ないのに相手のボタンがある');
        return out; });
      const say = (l) => [...new Set(l)].slice(0, 6).join(' / ');
      check(`${w}×${h}: ${r.n}技の名前が、言葉の途中で折れない`, r.n > 300 && !r.cut.length, say(r.cut)); check(`${w}×${h}: 名前・覚え方が枠からはみ出さない`, !r.over.length, say(r.over)); check(`${w}×${h}: 技を替えても、下の説明の位置が動かない`, !r.jump.length, say(r.jump)); check(`${w}×${h}: 名前が絵の真ん中、絵が間合いのボタンの真ん中とそろう`, !r.line.length, say(r.line));
      if (!i) check('8字からのカタカナに、切れ目がある(無ければ DEX_MONSUC_WORDS に足す)', !r.long.length, say(r.long));
    }));
    check('エラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await br.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
