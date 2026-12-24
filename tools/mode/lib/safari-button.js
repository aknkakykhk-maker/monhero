// iPhone の Safari だけで崩れる button を、ふだんの検査(Chromium)で見つける部品(2026-12-23 社長の iPhone・モード選びのソロライブの絵が札の左半分に縮んだ)。
//
// Safari は display:block(inline-block)の button でも、flex-direction と align-items を中身に使う。縦並び + 左寄せ・中央寄せが残っていると、中身が字の幅まで縮む。
//   Chromium は使わないので、見た目では気づけない。WebKit の実物で button の display 5種 × 並び 2種 × 寄せ 4種を測って、縮むのはこの組み合わせだけと確かめた。
//   直し方: その button に align-items:stretch(!important が要ることが多い)を付ける。
//
//   const { safariShrunkButtons } = require('./lib/safari-button');
//   const list = await page.evaluate(safariShrunkButtons, '[data-rhythm-mode-select]');   // 見えている button のうち、Safari で縮む物の名前。無ければ []
const safariShrunkButtons = (root) => [...(document.querySelector(root || 'body') || document.body).querySelectorAll('button')].filter((b) => {
  if (!b.getClientRects().length) return false;
  const s = getComputedStyle(b);
  if (!/^(block|inline-block)$/.test(s.display) || !/^column/.test(s.flexDirection) || /^(normal|stretch)$/.test(s.alignItems)) return false;
  return [...b.children].some((c) => c.getClientRects().length && !/^(absolute|fixed)$/.test(getComputedStyle(c).position)); // 中身が字だけ・重ねた絵だけなら、縮んでも見た目は変わらない
}).map((b) => b.getAttributeNames().find((n) => n.startsWith('data-')) || b.getAttribute('aria-label') || (b.innerText || '').trim().slice(0, 12));
module.exports = { safariShrunkButtons };
