// フレンドの「なにをしているか」の強化(r1223-594・595)の見本。shoot.js が、今の画面を開いたあとに重ねるだけで、ゲームには入らない。
// 中身(曲・育成・WAVE・できごと)は見本のための作り物。絵と部品は、いまゲームにある物だけを使う。
(() => {
  const h = React.createElement, S = 'images/home-refresh/scenes/', H = 'images/home-refresh/home/';
  const song = (id) => RHYTHM_SONGS.find((s) => s.songId === id);
  const mon = (id) => ALL_PLAYER_MONSTERS[id];
  const DIFF = { HELL: '#b3202c', EXPERT: '#a8382a', HARD: '#b5651d' };
  // 1人ぶんの「いま」。bg=場所の絵 / pos=絵の見せる所 / what=していること / main=曲名・モンスター名・モード名 / sub=プロフィールだけに出す
  const NOW = {
    'p-sora': { bg: `${S}beat.webp`, pos: '100% 60%', what: '演奏中', main: null, songId: 'only_my_railgun', diff: 'HELL', sub: 'モンヒロビート' },
    'p-minato': { bg: `${S}success.webp`, pos: '60% 62%', what: '育成中', extra: '2年目 11月', mons: ['Tiger'], main: 'ライガー', sub: 'モンヒロサクセス' },
    'p-yuzu': { bg: `${H}arena.webp`, pos: '60% 70%', what: 'バトル中', extra: 'WAVE 12', mons: ['Ham'], main: '極限チャレンジ', sub: 'モンヒロバトル' },
    'p-haru': { bg: 'images/story-bg/bq_op_01_field.jpg', pos: '50% 66%', what: '遠征中', mons: ['Golem', 'Mocchi', 'Pixie'], main: 'ゴーレムたち', sub: '遠征' },
    'p-kohaku': { bg: 'images/life-room/kiki-yoko-day.webp', pos: '60% 40%', what: '助手ライフ', stand: `${H}kiki.webp`, main: 'ききの部屋', sub: '助手ライフ' },
  };
  const LATE = { 'p-riku': 'HELLを初クリア' };           // 閉じている人の最近のできごと(一覧に1つだけ)
  const GOT = { 'p-minato': 'bond' };                    // その人から届いた声(顔の角の印)
  const NEWS = {
    'p-sora': [['song', 'freedom_dive', 'HELLを初クリア', '3時間前'], ['mon', 'Pixie', '育成完了・評価S', '昨日'], ['song', 'rising_hope', 'EXPERTをフルコンボ', '2日前']],
    'p-minato': [['mon', 'Tiger', '育成完了・評価S', '5時間前'], ['song', 'anima', 'HARDを初クリア', '昨日']],
    'p-haru': [['mon', 'Golem', '絆Lv.40になった', '昨日']],
  };
  const css = document.createElement('style');
  css.textContent = `
.fn-row.fn-row{isolation:isolate;overflow:hidden}
.fn-bg{position:absolute;z-index:-1;inset:0;border-radius:10px;background-size:cover}
.fn-bg::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(90deg,#0b1512f2 0 46%,#0b151299 62%,#0b151226 80%)}
.fn-hide{display:none!important}
.fn-in{display:flex;min-width:0;flex:1;align-items:center;gap:6px;align-self:stretch}
.fn-t{min-width:0;flex:1;padding-left:2px}
.fn-t>*{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.fn-t>b{color:#fff6dc;font-size:15px;font-weight:900;line-height:1.35}
.fn-t>em{color:#7fe0a0;font-size:11px;font-style:normal;font-weight:800;line-height:1.45}
.fn-t>strong{color:#fff6dc;font-size:13px;font-weight:800;line-height:1.4}
.fn-t .ex{margin-left:10px;font-style:normal}.fn-t.off>em{color:#a9b8b0}.fn-t.off>strong{color:#ffd96a}
.fn-art{position:relative;display:flex;flex:none;width:84px;height:64px;align-items:flex-end;justify-content:center}
.fn-art .mon{width:64px;height:64px;object-fit:contain;object-position:50% 100%;--mh-art-py:100%;filter:drop-shadow(0 3px 2px #000a)}
.fn-art.many .mon{width:40px;height:44px;margin:0 -6px}.fn-art.many .mon:first-child{order:2;width:56px;height:60px;z-index:1}.fn-art.many .mon:last-child{order:3}
.fn-art .stand{height:78px;margin-bottom:-14px;align-self:flex-start;object-fit:cover;object-position:50% 0}
.fn-jk{position:relative;width:60px;height:60px;border-radius:8px;box-shadow:0 0 0 2px #e0ad45,0 0 0 3.5px #0a0d0c,0 5px 6px 2px #000a}
.fn-jk>img{width:100%;height:100%;border-radius:8px;object-fit:cover}
.fn-jk>i{position:absolute;right:-7px;bottom:-5px;padding:1px 6px;border-radius:6px;color:#fff;font-size:10px;font-style:normal;font-weight:900;line-height:1.5;box-shadow:0 0 0 1.5px #0a0d0c}
.fn-got{position:absolute;z-index:2;left:46px;top:42px;display:flex;width:24px;height:24px;align-items:center;justify-content:center;border-radius:50%;background:#3a1626;box-shadow:0 0 0 2px #ff9cc4,0 0 0 3.5px #0a0d0c}
.fn-stage .rfb-me-stage{height:216px}.fn-stage .rfb-me-stage .fn-art{width:100%;height:100%;padding-bottom:58px}
.fn-stage .fn-art .mon{width:136px;height:136px}
.fn-stage .fn-art.many .mon{width:62px;height:74px;margin:0 -11px}.fn-stage .fn-art.many .mon:first-child{width:104px;height:116px}
.fn-stage .fn-jk{width:116px;height:116px}.fn-stage .fn-jk>i{right:-10px;font-size:13px;padding:1px 8px}
.fn-stage .rfb-me-face{margin-bottom:46px;width:112px;height:112px}
.fn-stage>.bg{height:100%!important;-webkit-mask:none!important;mask:none!important;border-radius:9px!important}
.fn-now{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:baseline;gap:8px;min-height:44px;padding:8px 12px;border-radius:0 0 9px 9px;background:#0b1512e0;align-items:center}
.fn-now>em{flex:none;color:#7fe0a0;font-size:13px;font-style:normal;font-weight:900}
.fn-now>b{min-width:0;flex:1;overflow:hidden;color:#fff6dc;font-size:16px;font-weight:900;text-overflow:ellipsis;white-space:nowrap}
.fn-now>small{flex:none;color:#cdbf9b;font-size:11px;font-weight:700}
.fn-voice{margin:12px 4px 4px}.fn-h{display:flex;justify-content:space-between;align-items:baseline;margin:0 2px 8px;color:#fff6dc;font-size:13px;font-weight:900}.fn-h small{color:#cdbf9b;font-size:11px;font-weight:700}
.fn-voice .bt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.fn-voice button{display:flex!important;min-height:66px;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:2px solid transparent;border-radius:12px;color:#fff6dc;font-size:11px;font-weight:900;background:linear-gradient(#ffffff2e,#0000 30%) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#46705d,#46705d) padding-box,linear-gradient(160deg,#fff3c0,#e0ad45 22%,#8a5a18 48%,#f4d27c 62%,#a36f22 82%,#ffe9a8) border-box;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12;white-space:nowrap}
.fn-voice button.sent{transform:translateY(4px);background:#16241f padding-box,linear-gradient(#a3b0a8,#4a5850) border-box;box-shadow:0 0 0 1.5px #0a0d0c}
.fn-voice button.sent>.ink{display:flex;width:44px;height:44px;margin:-2px 0;align-items:center;justify-content:center;border:2.5px solid #ff6a5c;border-radius:50%;color:#ff6a5c;font-size:12px;transform:rotate(-12deg)}
.fn-news{margin:16px 4px 6px}.fn-news>div:not(.fn-h){display:flex;align-items:center;gap:10px;min-height:52px;border-top:1px solid #47574f}
.fn-news .pic{display:flex;flex:none;width:42px;height:42px;align-items:flex-end;justify-content:center;overflow:hidden;border-radius:8px;background:#1b2f27}.fn-news .pic img{width:100%;height:100%;object-fit:cover}.fn-news .pic .mon{object-fit:contain}
.fn-news p{min-width:0;flex:1;margin:0}.fn-news p>*{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fn-news p b{color:#fff6dc;font-size:13px;font-weight:900}.fn-news p span,.fn-news time{color:#cdbf9b;font-size:11px;font-weight:700}
@media(max-width:359px){.fn-t .ex{display:none}.fn-art{width:66px}.fn-art .mon{width:56px;height:58px}.fn-art.many .mon{width:32px;height:36px}.fn-art.many .mon:first-child{width:46px;height:52px}.fn-jk{width:50px;height:50px}.fn-in{gap:3px}.fn-got{left:38px;top:40px}.fn-t>b{font-size:13px}.fn-t>strong{font-size:11px;letter-spacing:-.02em}.fn-stage .rfb-me-face{width:92px;height:92px}.fn-stage .fn-jk{width:98px;height:98px}.fn-now>b{font-size:13px}.fn-now>em{font-size:11px}.fn-voice .bt{gap:6px}}
@media(orientation:landscape) and (max-height:600px){.fn-stage .rfb-me-stage{height:196px}.fn-stage .rfb-me-face{width:96px;height:96px;margin-bottom:52px}.fn-stage .fn-art .mon{width:116px;height:116px}.fn-stage .fn-jk{width:104px;height:104px}}
`;
  document.head.appendChild(css);
  const Jacket = ({ s, d }) => h('span', { className: 'fn-jk' }, h('img', { src: rhythmSongArtThumbSrc(s), alt: '' }), h('i', { style: { background: DIFF[d] || '#444' } }, d));
  const Art = ({ n, big }) => {
    if (n.songId) return h('span', { className: 'fn-art' }, h(Jacket, { s: song(n.songId), d: n.diff }));
    if (n.stand) return h('span', { className: 'fn-art' }, h('img', { className: 'stand', src: n.stand, alt: '' }));
    return h('span', { className: `fn-art${n.mons.length > 1 ? ' many' : ''}` }, n.mons.map((id) => h(RfbArt, { key: id, src: big ? mon(id).imgUrl : monsterSmallIconUrl(mon(id)), maxHeight: big ? 146 : 64, className: 'mon' })));
  };
  const mainOf = (n) => (n.songId ? rhythmSongFullName(song(n.songId)) : n.main);
  const mount = (parent, before, el, tag = 'div', cls = '') => { const box = document.createElement(tag); box.className = cls; box.dataset.fn = '1'; parent.insertBefore(box, before); ReactDOM.createRoot(box).render(el); return box; };
  const list = () => document.querySelectorAll('[data-friend-row]').forEach((row) => {
    if (row.querySelector('[data-fn]')) return;
    const id = row.dataset.friendRow, n = NOW[id], who = row.querySelector('.rfb-who'), fav = row.querySelector('.rfb-fav'), name = who.querySelector('b').textContent, star = row.querySelector('[data-friend-star]').parentElement;
    who.classList.add('fn-hide');
    if (n) {
      row.classList.add('fn-row'); if (fav) fav.classList.add('fn-hide');
      mount(row, row.firstChild, null, 'div', 'fn-bg').style.cssText = `background-image:url(${n.bg});background-position:${n.pos}`;
      mount(row, star, h(React.Fragment, null, h('div', { className: 'fn-t' }, h('b', null, name), h('em', null, `● ${n.what}`, n.extra ? h('i', { className: 'ex' }, n.extra) : null), h('strong', null, mainOf(n))), h(Art, { n })), 'div', 'fn-in');
    } else {
      const seen = who.querySelector('[data-friend-presence]').textContent.replace('に開きました', '');
      mount(row, fav || star, h('div', { className: 'fn-t off' }, h('b', null, name), h('em', null, seen), LATE[id] ? h('strong', null, LATE[id]) : null), 'div', 'fn-in');
    }
    if (GOT[id]) mount(row, null, h(GameMark, { id: GOT[id], size: 15 }), 'span', 'fn-got');
  });
  const VOICES = [['bond', 'いいね'], ['fire', 'がんばれ'], ['crown', 'おめでとう'], ['friend', '遊ぼう']];
  const profile = (id) => {
    document.querySelectorAll('[data-friends-profile] [data-fn]').forEach((x) => x.remove());
    const root = document.querySelector('[data-friends-profile]'), n = NOW[id], card = root.querySelector('.rfb-buddy'), nameBox = root.querySelector('.rfb-buddy-name');
    card.classList.add('fn-stage');
    const bg = card.querySelector('.bg'); bg.src = n.bg; bg.style.objectPosition = n.pos;
    const stage = card.querySelector('.rfb-me-stage'); stage.querySelector('.rfb-me-mon').classList.add('fn-hide');
    mount(stage, null, h(Art, { n, big: true }), 'div', '').style.cssText = 'height:100%;display:contents';
    mount(card, null, h(React.Fragment, null, h('em', null, `● ${n.what}`), h('b', null, mainOf(n)), n.extra ? h('small', null, n.extra) : null), 'div', 'fn-now');
    const pres = nameBox.querySelector('[data-friend-presence]'); pres.classList.add('fn-hide'); nameBox.querySelector('[data-friend-presence-sub]')?.classList.add('fn-hide');
    const next = nameBox.nextSibling, par = nameBox.parentElement;
    mount(par, next, h(React.Fragment, null, h('div', { className: 'fn-h' }, '声をかける', h('small', null, id === 'p-sora' ? 'あと2回' : 'あと3回')),
      h('div', { className: 'bt' }, VOICES.map(([m, t], i) => (id === 'p-sora' && i === 1
        ? h('button', { key: t, className: 'sent', type: 'button' }, h('span', { className: 'ink' }, '応援'), t) : h('button', { key: t, type: 'button' }, h(GameMark, { id: m, size: 26 }), t))))), 'section', 'fn-voice');
    mount(par, next, h(React.Fragment, null, h('div', { className: 'fn-h' }, '最近のできごと'), (NEWS[id] || []).map(([k, ref, t, w]) => h('div', { key: ref + t },
      h('span', { className: 'pic' }, k === 'song' ? h('img', { src: rhythmSongArtThumbSrc(song(ref)), alt: '' }) : h(RfbArt, { src: monsterSmallIconUrl(mon(ref)), maxHeight: 42, className: 'mon' })),
      h('p', null, h('b', null, t), h('span', null, k === 'song' ? rhythmSongFullName(song(ref)) : mon(ref).name)), h('time', null, w)))), 'section', 'fn-news');
  };
  // 設定の説明(案)
  const setting = () => { document.querySelectorAll('[data-fn]').forEach((x) => x.remove()); const p = document.querySelector('[data-friend-presence-setting] p'); p.textContent = '遊んでいる曲・育てているモンスター・最近のできごとも、フレンドに見えます。切にすると「ログイン中」とだけ出ます。'; p.style.fontSize = '11px'; p.closest('[data-friend-presence-setting]').scrollIntoView({ block: 'center' }); };
  window.__mihon = { list, profile, setting };
})();
