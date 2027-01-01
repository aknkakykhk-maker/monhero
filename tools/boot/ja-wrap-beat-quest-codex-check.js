#!/usr/bin/env node
// ビートクエストの図鑑の名前が、言葉の途中で折れないか・字が切れないかを、本物の画面で全部の品について数える(2027-01-01)。
//   node tools/boot/ja-wrap-beat-quest-codex-check.js   先に node tools/build.js
//   「迷路のどん／ぐり」「記録所の拍／子計」と折れていた。320×568・390×844・844×390 で、全部見つけた図鑑を描き、
//   ① 名前の行が、折ってよい印(<wbr>)の無い所で変わっていない ② ja-wrap-beat-screen-check.js の数え方(SCAN)でも0件 ③ 名前が枠の外へ出ていない
//   ④ 1つずつ押した時の、下(横は右)の欄の名前も同じ。保存は見るブラウザの中だけ
'use strict';
const { SCAN } = require('./ja-wrap-beat-screen-check');
require('../mode/lib/beat-quest-battle-page')(async ({ page, ev, must }) => {
  await ev(() => beatQuestGuideStop(true));
  for (const size of ['320x568', '390x844', '844x390']) {
    const [width, height] = size.split('x').map(Number); await page.setViewportSize({ width, height });
    const got = await ev(async () => {
      await document.fonts.ready;
      const slot = document.createElement('div'); slot.id = 'cx-slot'; slot.style.cssText = 'position:fixed;inset:0;z-index:100000;isolation:isolate'; document.body.append(slot);
      const all = bqgCodexAll(), frame = () => new Promise((ok) => requestAnimationFrame(ok));
      const st = { ...BEAT_QUEST_STORE.get(), arms: beatQuestNormalizeArms({ items: [], met: all.filter((c) => c.form).map((c) => `${c.form}-1`) }), codex: { got: Object.fromEntries(all.filter((c) => !c.form).map((c) => [c.id, 3])) }, gear: { items: [] } };
      window.__cxRoot = ReactDOM.createRoot(slot); ReactDOM.flushSync(() => window.__cxRoot.render(React.createElement(BeatQuestGearCodex, { st, onBack: () => {} }))); await frame(); await frame();
      // 行が変わった所を1字ずつ見る。手前が <wbr> なら、折ってよい所
      const cuts = (el) => {
        const out = [], range = document.createRange(), tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let last = null, text = '';
        for (let n = tw.nextNode(); n; n = tw.nextNode()) for (let i = 0; i < n.length; i++) {
          range.setStart(n, i); range.setEnd(n, i + 1); const r = range.getBoundingClientRect(), free = i === 0 && n.previousSibling && n.previousSibling.nodeName === 'WBR';
          if (last !== null && r.top > last + 3 && !free) out.push(`${text}／${n.data.slice(i)}`); last = r.top; text += n.data[i];
        }
        const range2 = document.createRange(); range2.selectNodeContents(el); const a = range2.getBoundingClientRect(), b = el.getBoundingClientRect();
        if (a.right > b.right + 1 || a.left < b.left - 1 || a.right > innerWidth || a.bottom > b.bottom + 2) out.push(`枠の外: ${text}`);
        return out;
      };
      const names = [...slot.querySelectorAll('.mhqg-cx p')], bad = names.flatMap(cuts), wrong = all.filter((c, i) => !names[i] || names[i].textContent !== c.name).map((c) => c.name), side = [];
      for (const b of slot.querySelectorAll('[data-beat-quest-gear-codex-item]')) { ReactDOM.flushSync(() => b.click()); side.push(...cuts(slot.querySelector('[data-beat-quest-gear-codex-hint] b'))); }
      return { n: all.length, shown: names.length, wrong, bad, side, two: names.filter((p) => p.querySelector('wbr')).length };
    });
    // SCAN は見えている所だけを数えるので、一覧を画面の高さずつ送って全部見る
    const scan = new Set();
    for (let y = 0; y < 40; y++) {
      const more = await ev((k) => { const l = document.querySelector('#cx-slot .mhqg-list'); l.scrollTop = k * Math.max(60, l.clientHeight - 40); return k * Math.max(60, l.clientHeight - 40) < l.scrollHeight; }, y);
      if (!more) break; for (const x of await ev(SCAN)) scan.add(x);
    }
    await ev(() => { window.__cxRoot.unmount(); document.querySelector('#cx-slot').remove(); });
    must(got.n > 40 && got.shown === got.n && !got.wrong.length, `${size}: ${got.n}品の名前が全部、本当の名前で出ている${got.wrong.length ? `(違う: ${got.wrong.slice(0, 5).join('・')})` : ''}`);
    must(!got.bad.length, `${size}: 一覧の名前が、言葉の途中で折れず枠に収まる${got.bad.length ? `(${got.bad.length}件: ${got.bad.join('・')})` : ''}`);
    must(!got.side.length, `${size}: 押した品の名前も同じ${got.side.length ? `(${got.side.join('・')})` : ''}`);
    must(!scan.size, `${size}: モンヒロビートの画面と同じ数え方でも0件${scan.size ? `(${[...scan].join('・')})` : ''}`);
  }
});
