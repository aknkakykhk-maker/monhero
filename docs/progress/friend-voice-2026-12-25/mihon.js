// 「声をかける」(r1223-595・604・606)の見本。shoot.js が、今の画面を開いたあとに重ねるだけで、ゲームには入らない。
// 届いた声・残り回数は作り物。絵は、いまゲームにある印だけを使う。
(() => {
  const h = React.createElement;
  const FOUR = [['bond', 'いいね'], ['fire', 'がんばれ'], ['crown', 'おめでとう'], ['friend', '遊ぼう']];
  const SIX = [['bond', 'いいね'], ['star', 'すごい'], ['fire', 'がんばれ'], ['crown', 'おめでとう'], ['gift', 'ありがとう'], ['friend', '遊ぼう']];
  const css = document.createElement('style');
  css.textContent = `
.fv{margin-top:12px}.fv-h{display:flex;align-items:baseline;justify-content:space-between}.fv-h small{color:#cdbf9b;font-size:11px;font-weight:700}
.fv-got{display:flex;align-items:center;gap:10px;margin-top:6px;padding:8px 10px;border-radius:12px;background:#0b1512;box-shadow:inset 0 0 0 1px #47574f}
.fv-got p{min-width:0;flex:1;margin:0;color:#fff6dc;font-size:13px;font-weight:900;line-height:1.4}.fv-got p span{display:inline-block}.fv-got p small{display:block;color:#cdbf9b;font-size:11px;font-weight:700}
.fv-bt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px;padding:0 2px 6px}.fv-bt.six{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:12px}
html[data-mh-refresh] [data-rfb="friends"] .fv button,.fv button{display:flex;min-width:0;min-height:66px;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:0;border:2px solid transparent;border-radius:12px;color:#fff6dc;font-size:11px;font-weight:900;line-height:1.3;background:linear-gradient(#5b8371 0 50%,#46705d 50%) padding-box,linear-gradient(#f4d27c,#a36f22) border-box;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12;white-space:nowrap}
html[data-mh-refresh] [data-rfb="friends"] .fv-got button{min-width:88px;min-height:44px;flex:none;font-size:13px;box-shadow:0 0 0 1.5px #0a0d0c,0 2px 0 1.5px #3b2a12}
html[data-mh-refresh] [data-rfb="friends"] .fv button.sent{transform:translateY(4px);color:#cdbf9b;background:linear-gradient(#16241f,#16241f) padding-box,linear-gradient(#7d8b83,#4a5850) border-box;box-shadow:0 0 0 1.5px #0a0d0c}
html[data-mh-refresh] [data-rfb="friends"] .fv button.off{transform:translateY(4px);color:#93a199;background:linear-gradient(#26332d,#26332d) padding-box,linear-gradient(#5b6a62,#3c4842) border-box;box-shadow:0 0 0 1.5px #0a0d0c}.fv button.off svg{opacity:.4;filter:grayscale(1)}
.fv .ink{display:flex;width:32px;height:32px;margin:-3px 0;align-items:center;justify-content:center;border:2.5px solid #ff6a5c;border-radius:50%;color:#ff6a5c;font-size:16px;font-weight:900;line-height:1;transform:rotate(-12deg)}
.fv-dot{position:absolute;z-index:3;left:46px;top:42px;display:flex;width:26px;height:26px;align-items:center;justify-content:center;border-radius:50%;background:#3a1626;box-shadow:0 0 0 2px #ff9cc4,0 0 0 3.5px #0a0d0c}
@media(max-width:359px){.fv-bt{gap:6px}.fv-dot{left:30px;top:36px;width:24px;height:24px}}
@media(orientation:landscape) and (max-height:600px){.fv-bt.six{grid-template-columns:repeat(6,minmax(0,1fr))}}
`;
  document.head.appendChild(css);
  const Btn = ({ m, t, state }) => h('button', { type: 'button', className: state || undefined }, state === 'sent' ? h('span', { className: 'ink' }, '済') : h(GameMark, { id: m, size: 26 }), t);
  // got=[印, 言葉, 時刻] / sent=もう送った言葉 / left=今日の残り / thanks=お礼を返した
  const Voice = ({ words, got, sent, left, thanks }) => h('section', { className: 'fv', 'data-voice': '' },
    h('div', { className: 'fv-h' }, h(ScreenSectionLabel, null, '声をかける'), h('small', null, left ? `今日あと${left}回` : 'つづきは明日')),
    got ? h('div', { className: 'fv-got' }, h(GameMark, { id: got[0], size: 26 }), h('p', null, h('span', null, `「${got[1]}」`), h('span', null, 'が届きました'), h('small', null, got[2])),
      words === FOUR ? h('button', { type: 'button', className: thanks ? 'sent' : !left ? 'off' : undefined }, 'ありがとう') : null) : null,
    h('div', { className: `fv-bt${words.length > 4 ? ' six' : ''}` }, words.map(([m, t]) => h(Btn, { key: t, m, t, state: sent.includes(t) ? 'sent' : left ? '' : 'off' }))));
  const mount = (parent, before, el, tag) => { const box = document.createElement(tag); box.dataset.fv = '1'; parent.insertBefore(box, before); ReactDOM.createRoot(box).render(el); return box; };
  window.__voice = {
    list: () => { const row = document.querySelector('[data-friend-row="p-sora"]'); row.style.position = 'relative'; mount(row, null, h(GameMark, { id: 'fire', size: 16 }), 'span').className = 'fv-dot'; },
    profile: (o) => { document.querySelectorAll('[data-fv]').forEach((x) => x.remove()); const name = document.querySelector('[data-friends-profile] .rfb-buddy-name'); const box = mount(name.parentElement, name.nextSibling, h(Voice, { ...o, words: o.six ? SIX : FOUR }), 'div'); setTimeout(() => box.scrollIntoView({ block: 'center' }), 50); },
    setting: () => { const p = document.querySelector('[data-friend-presence-setting]'), q = p.cloneNode(true); q.dataset.fv = '1'; q.style.marginTop = '0'; q.querySelector('span').textContent = 'フレンドの声を受け取る'; q.querySelector('p').textContent = '「いいね」などの短い声が届きます。'; p.parentElement.insertBefore(q, p.nextSibling); p.scrollIntoView({ block: 'center' }); },
  };
})();
