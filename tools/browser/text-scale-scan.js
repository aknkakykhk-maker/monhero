// 端末の設定で字が大きく出る人の画面で、字がふつうの時には無かった崩れを拾う(2026-12-27)。
//
//   SHOT_TEXT_SCAN=120 node tools/browser/visual-shoot.js --sizes tate,fold      撮る画面ごとに調べ、結果は summary.md に「字の拡大」で出る
//
// 同じ画面のまま字の倍率だけを 100% → 120% に替えて比べ、120% の時だけの物を出す(前からある物は出さない)。
//   折れ   … 言葉の途中で行が変わった(「ステー／タス」)
//   1文字  … 最後の行に1文字だけ落ちた
//   切れ   … 送れない枠の外へ出て、字が見えなくなった(「…」で省く所は数えない)
//   はみ出し … ボタンの外へ字が出た
const STYLE_ID = 'mh-text-scale-scan';

const setScale = (page, v) => page.evaluate(([id, z]) => {
  const e = document.getElementById(id) || document.head.appendChild(Object.assign(document.createElement('style'), { id }));
  e.textContent = z === 100 ? '' : `html,body,.alu{-webkit-text-size-adjust:${z}%!important;text-size-adjust:${z}%!important}`;
}, [STYLE_ID, v]);

const collect = (page) => page.evaluate(() => {
  const out = [], seg = new Intl.Segmenter('ja', { granularity: 'word' });
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const rectOf = (n, a, b) => { const g = document.createRange(); g.setStart(n, a); g.setEnd(n, b); return [...g.getClientRects()].filter((r) => r.width > 0.5 && r.height > 2); };
  while (walk.nextNode()) {
    const n = walk.currentNode, el = n.parentElement, raw = n.textContent, text = raw.trim();
    if (!text || !el || /^(SCRIPT|STYLE|TITLE|OPTION)$/.test(el.tagName)) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const rects = rectOf(n, 0, raw.length); if (!rects.length) continue;
    const st = getComputedStyle(el); if (st.writingMode !== 'horizontal-tb' || parseFloat(st.fontSize) < 4) continue;
    const box = rects.reduce((a, r) => ({ l: Math.min(a.l, r.left), r: Math.max(a.r, r.right), t: Math.min(a.t, r.top), b: Math.max(a.b, r.bottom) }), { l: 1e9, r: -1e9, t: 1e9, b: -1e9 });
    if (box.r < 0 || box.l > innerWidth || box.b < 0 || box.t > innerHeight) continue;
    // 下に隠れた画面(窓や全面の画面の裏)の字は見ない
    const mid = rects[0], top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, mid.left + mid.width / 2)), Math.min(innerHeight - 1, Math.max(0, mid.top + mid.height / 2)));
    if (top && !top.contains(el) && !el.contains(top) && !(el.closest('button') && el.closest('button').contains(top))) continue;
    const btn = el.closest('button,[role="button"],[role="tab"]'), push = (kind, detail) => out.push({ kind, text: text.slice(0, 40), detail, label: !!btn || text.length <= 14 });
    // 切れ: 送れない枠(overflow hidden / clip)の外へ出たか。横に送れる中・「…」は見ない
    let cut = '', hidden = false;
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const c = getComputedStyle(p), r = p.getBoundingClientRect(), hid = (v) => v === 'hidden' || v === 'clip';
      if (r.width <= 2 || r.height <= 2) { hidden = true; break; }
      if (/auto|scroll/.test(c.overflowX + c.overflowY)) { if (box.b <= r.top + 1 || box.t >= r.bottom - 1 || box.r <= r.left + 1 || box.l >= r.right - 1) hidden = true; break; }
      if (hid(c.overflowX) || hid(c.overflowY)) {
        if (box.b <= r.top + 1 || box.t >= r.bottom - 1 || box.r <= r.left + 1 || box.l >= r.right - 1) { hidden = true; if (!cut) cut = '全部'; break; }
        const side = Math.max(box.r - r.right, r.left - box.l), down = box.b - r.bottom, size = parseFloat(st.fontSize);
        if (!cut && hid(c.overflowX) && c.textOverflow !== 'ellipsis' && side > 2) cut = `横 ${Math.round(side)}px`;
        if (!cut && hid(c.overflowY) && c.webkitLineClamp === 'none' && down > size * 0.35) cut = `下 ${Math.round(down)}px`;
      }
      if (c.position === 'fixed') break;
    }
    if (cut && cut !== '全部') push('切れ', cut);
    if (hidden) continue;
    if (btn && !cut) { const r = btn.getBoundingClientRect(), over = Math.max(box.r - r.right, r.left - box.l); if (over > 0.5 && over < 80) push('はみ出し', `ボタンの外へ ${Math.round(over * 10) / 10}px`); }
    // 折れ: 言葉(カタカナの続きは1つの言葉とみなす)の途中で行が変わったか
    const words = [...raw.matchAll(/[ァ-ヴー]{2,}|[A-Za-z]{2,}/g)].map((m) => [m.index, m[0]]);
    for (const w of seg.segment(raw)) if (w.isWordLike && w.segment.length >= 2 && !words.some(([i, t]) => w.index < i + t.length && i < w.index + w.segment.length)) words.push([w.index, w.segment]);
    const topOf = (i) => { if (i < 0) return null; const r = rectOf(n, i, i + 1)[0]; return r ? { y: r.top + r.height / 2, x: r.left } : null; };
    const wrapped = (a, b) => a && b && b.y - a.y > 4 && b.x < a.x - 1; // 🔄横で回した画面は、続きの字が下へ並ぶだけ(左へ戻らない)
    for (const [i, w] of words) {
      let cutAt = -1, prev = null;
      for (let k = i; k < i + w.length; k++) { const y = topOf(k); if (wrapped(prev, y)) { cutAt = k; break; } if (y !== null) prev = y; }
      if (cutAt > 0) { push('折れ', `${raw.slice(i, cutAt)}／${raw.slice(cutAt, i + w.length)}`); break; }
    }
    const last = topOf(raw.trimEnd().length - 1), before = topOf(raw.trimEnd().length - 2);
    if (text.length >= 3 && wrapped(before, last) && /[^\s。、！？!?)）」』♪✨]/.test(text.slice(-1))) push('1文字', `最後の「${text.slice(-1)}」だけが次の行`);
  }
  return out;
});

async function scanTextScale(page, scale) {
  const wait = () => page.waitForTimeout(350);
  await setScale(page, 100); await wait();
  const base = new Set((await collect(page)).map((x) => `${x.kind}|${x.text}`));
  await setScale(page, scale); await wait();
  const seen = new Set(), found = [];
  for (const x of await collect(page)) { const k = `${x.kind}|${x.text}`; if (!base.has(k) && !seen.has(k)) { seen.add(k); found.push(x); } }
  await setScale(page, 100);
  return found;
}
module.exports = { scanTextScale, setScale, collect };
