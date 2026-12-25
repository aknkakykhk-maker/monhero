// 「フレンドへ飛ぶ」(r1223-679)の見本。shoot.js が、今の一覧を開いたあとに重ねるだけで、ゲームには入らない。
(() => {
  const GO = { 'p-yuzu': ['観戦', 1], 'p-nagi': ['参加', 1], 'p-sora': ['遊ぶ'], 'p-kohaku': ['訪ねる'], 'p-minato': ['遊ぶ'] };
  const css = document.createElement('style');
  css.textContent = `
[data-friend-row]{position:relative}
.fj-go{position:absolute;z-index:3;right:62px;bottom:-9px;min-width:64px;height:28px;padding:0 12px;border:1.5px solid #0a0d0c;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;line-height:1;white-space:nowrap;color:#eaf6ee;background:linear-gradient(#53796a 0 50%,#456a5c 50%);box-shadow:inset 0 0 0 1px #9fc4b3aa,0 3px 0 #0a0d0c}
.fj-go.live{color:#2a1a02;background:linear-gradient(#ffd96a 0 50%,#efb93c 50%);box-shadow:inset 0 0 0 1px #fff3c4,0 3px 0 #5b3a06}
[data-friend-row].fj-on{margin-bottom:9px}
.fn-jk>i{top:-6px;bottom:auto!important}
.fj-a,.fj-b{display:none}
.tobu-map .fj-a,.tobu-map .fj-b{position:absolute;z-index:2;display:flex;align-items:flex-start;justify-content:center;top:3px;bottom:3px;border-radius:10px;font-size:10px;font-weight:900;color:#fff}
.tobu-map .fj-a{left:3px;border:2px solid #7cc7ff;background:#2b8fe038}.tobu-map .fj-b{border:2px solid #ffd96a;background:#ffc83238}
`;
  document.head.appendChild(css);
  for (const row of document.querySelectorAll('[data-friend-row]')) {
    const go = GO[row.dataset.friendRow], w = row.clientWidth, a = document.createElement('span'), left = 70, star = 56;
    if (row.dataset.friendRow === 'p-nagi') { const t = row.querySelector('.fn-t'); if (t) { t.querySelector('em').innerHTML = '● 部屋で待ち中 3/5人'; t.querySelector('strong').textContent = 'モンヒロビート'; } }
    a.className = 'fj-a'; a.style.width = `${go ? left - 3 : w - star - 6}px`; row.appendChild(a);
    if (!go) continue;
    row.classList.add('fj-on');
    const b = document.createElement('span'); b.className = 'fj-b'; b.style.left = `${left + 3}px`; b.style.right = `${star + 3}px`; row.appendChild(b);
    const p = document.createElement('span'); p.className = `fj-go${go[1] ? ' live' : ''}`; p.textContent = go[0]; row.appendChild(p);
  }
})();
