(() => {
  const V = '__V__';
  const SWORD = `<svg viewBox="0 0 32 32" aria-hidden="true"><g stroke="#2a1006" stroke-width="1.6" stroke-linejoin="round"><path d="M25.5 3.5 28.5 6.5 14 21 11 18Z" fill="#e8eef7"/><path d="M25.5 3.5 28.5 6.5 20 15Z" fill="#aab6c8" stroke="none"/><path d="M8 15.5 16.5 24 14.5 26 6 17.5Z" fill="#f6c445"/><path d="M10.5 21.5 5.5 26.5" stroke-width="4.6" stroke-linecap="round"/><path d="M10.5 21.5 5.5 26.5" stroke="#8a4b1c" stroke-width="2.4" stroke-linecap="round"/><circle cx="4.6" cy="27.4" r="2.2" fill="#f6c445"/></g></svg>`;
  const SHIELD = `<svg viewBox="0 0 32 32" aria-hidden="true"><g stroke="#0a1633" stroke-width="1.6" stroke-linejoin="round"><path d="M16 2.5 27.5 6.5V15c0 7-5 11.5-11.5 14.5C9.5 26.5 4.5 22 4.5 15V6.5Z" fill="#dfe6f2"/><path d="M16 5.5 24.8 8.6V15c0 5.4-3.7 9-8.8 11.6-5.1-2.6-8.8-6.2-8.8-11.6V8.6Z" fill="#2f6fe0"/><path d="M16 5.5 24.8 8.6V15c0 5.4-3.7 9-8.8 11.6Z" fill="#1d4fb0" stroke="none"/><path d="M16 9.5v13M10.5 14h11" stroke="#f6c445" stroke-width="2.6" stroke-linecap="round"/></g></svg>`;
  const css = `
  .bqb{position:relative;width:100%;min-height:54px;margin:0 0 5px;display:flex;align-items:center;justify-content:center;gap:10px;border-radius:12px;border:2px solid var(--e);color:#fff;font-size:20px;font-weight:900;letter-spacing:.12em;line-height:1;
    background:linear-gradient(180deg,var(--f1) 0 54%,var(--f2) 54% 100%);box-shadow:0 4px 0 var(--u);text-shadow:0 2px 0 var(--u),0 0 1px var(--u);}
  .bqb::before{content:'';position:absolute;left:10px;right:10px;top:3px;height:2px;border-radius:2px;background:#fff;opacity:.45}
  .bqb svg{width:30px;height:30px;flex:0 0 auto;filter:drop-shadow(0 2px 0 rgba(0,0,0,.35))}
  .bqb.atk{--f1:#ff8a4c;--f2:#e2361c;--e:#ffd2b8;--u:#6e1408}
  .bqb.def{--f1:#6aa8ff;--f2:#2457d6;--e:#cfe2ff;--u:#0d2463}
  /* B 紋章: 左に丸い紋章を張り出す */
  .bqb.vB{padding-left:56px;justify-content:center}
  .bqb.vB .md{position:absolute;left:-4px;top:50%;transform:translateY(-52%);width:58px;height:58px;border-radius:999px;display:flex;align-items:center;justify-content:center;border:3px solid var(--e);background:radial-gradient(circle at 50% 38%,var(--f1),var(--f2) 70%);box-shadow:0 3px 0 var(--u)}
  .bqb.vB .md svg{width:38px;height:38px}
  .bqb.vB span{margin-left:-28px;font-size:22px;letter-spacing:.3em}
  /* C 斜めの大板: 板を斜めに切り、絵を板の上へはみ出させる */
  .bqb.vC{transform:skewX(-12deg);border-radius:8px;min-height:56px;border-width:3px;margin:6px 14px 6px;width:calc(100% - 28px)}
  .bqb.vC>*{transform:skewX(12deg)}
  .bqb.vC svg{width:52px;height:52px;margin:-14px 0 -8px -6px}
  .bqb.vC span{font-size:24px;letter-spacing:.25em;-webkit-text-stroke:5px var(--u);paint-order:stroke fill;text-shadow:0 3px 0 var(--u)}
  .bqb.vC::after{content:'';position:absolute;inset:0;border-radius:6px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 8px,transparent 8px 16px);pointer-events:none;transform:none}
  `;
  if (!document.getElementById('bqb-mock')) { const s = document.createElement('style'); s.id = 'bqb-mock'; s.textContent = css; document.head.appendChild(s); }
  const a = document.querySelector('[data-beat-quest-attack]'), g = document.querySelector('[data-beat-quest-guard]');
  const b = a || g; if (!b) return;
  const atk = !!a, ico = atk ? SWORD : SHIELD, word = atk ? '攻撃' : '防御';
  b.className = `bqb ${atk ? 'atk' : 'def'} v${V}`;
  b.innerHTML = V === 'B' ? `<i class="md">${ico}</i><span>${word}</span>` : `${ico}<span>${word}</span>`;
})();
