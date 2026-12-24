// 見本の中身(ブラウザの中で走る)。本物の全国ランキングの画面の、送れる所だけを差し替える。
// 名前・点・時刻はすべて作り物。本番の記録は読まない・送らない。ゲームの画面(src/parts)は直していない。
/* global RHYTHM_SONGS, rhythmSongArtSrc, rhythmDemoSongs, rhythmDemoDifficulties, RHYTHM_PLAY_DIFFICULTIES, rhythmRankForScore, RHYTHM_RANK_COLORS */
(view) => {
  const main = document.querySelector('main[data-rhythm-ranking]'); if (!main) return 'no main';
  const DF = { EASY: '#8feac6', NORMAL: '#93dcff', HARD: '#f8d68b', EXPERT: '#ff9dba', MASTER: '#ddb4ff', HELL: '#ff8b9b', SINGULARITY: '#fff3d2' };
  const face = (n) => `images/monster-icons/face/${n}.png`;
  const PEOPLE = [['ひまわりさん', 'mocchi'], ['ももまる', 'suezo'], ['くろねこ太郎', 'golem'], ['モッチー大好き倶楽部の会長', 'tiger'], ['れい', 'ham'], ['そらまめ', 'pixie'], ['たけのこ', 'c010'], ['ゆきんこ', 'c011'], ['あおい', 'c012'], ['みかん3世', 'c013'], ['ライガー使い', 'c014'], ['ことり', 'c015']].map(([name, f]) => ({ name, f }));
  const ME = 4;
  let seed = 41; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  const songs = rhythmDemoSongs(RHYTHM_SONGS).filter((s) => rhythmSongArtSrc(s));
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const full = (s) => (typeof rhythmSongFullName === 'function' ? rhythmSongFullName(s) : '') || s.displayName;
  const n = (x) => x.toLocaleString();
  const art = (s) => `<i class="rx-art"><img src="${rhythmSongArtSrc(s)}" alt=""></i>`;
  const ava = (p, big) => `<img class="rx-ava${big ? ' big' : ''}" src="${face(p.f)}" alt="">`;
  const letter = (score) => { const r = rhythmRankForScore(score); return `<b class="rx-rank ${RHYTHM_RANK_COLORS[r] || ''}">${r}</b>`; };
  const diffs = (cur, withAll) => `<div class="rx-diffs">${[...(withAll ? ['ALL'] : []), 'EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL', 'SINGULARITY'].map((d) => `<button type="button" data-rhythm-ranking-diff="${d}" aria-pressed="${d === cur}"><span style="color:${DF[d] || '#fff'}"${d === 'SINGULARITY' ? ' class="rx-long"' : ''}>${d === 'ALL' ? '全難易度' : d}</span></button>`).join('')}</div>`;
  const seg = (cur) => `<div class="rx-seg">${[['all', '全曲'], ['recent', '最近の記録'], ['people', '人']].map(([k, l]) => `<button type="button" data-rhythm-event-phase="${k}" ${k === cur ? 'data-rhythm-event-phase-active="1"' : ''}>${l}</button>`).join('')}</div>`;
  const sort = (l) => `<button type="button" class="mhg-plate thin rx-sort"><span>${l} ▼</span></button>`;
  // 上のタブの先頭に「みんな」を足し、選ぶ
  const tabs = main.querySelector('[data-rhythm-ranking-tabs]');
  if (!tabs.querySelector('[data-rx]')) { const t = tabs.firstElementChild.cloneNode(true); t.textContent = 'みんな'; t.setAttribute('data-rx', '1'); t.setAttribute('data-rhythm-ranking-tab', 'all'); tabs.prepend(t); }
  [...tabs.children].forEach((b) => { b.removeAttribute('data-rbt-on'); }); tabs.firstElementChild.setAttribute('data-rbt-on', '1');
  const box = main.querySelector('[data-rhythm-ranking-scroll]');
  let html = '';
  if (view === 'all') {
    const rows = songs.slice(4, 26).map((s, i) => { const top = PEOPLE[[0, 1, 0, 2, 3, 0, 5, 1, 4, 2][i % 10]]; const cnt = 24 - i; const mine = [3, 5, 2, 0, 7, 4, 0, 6, 1, 0][i % 10]; return { s, top, score: 1000000 - Math.floor(rnd() * 26000), cnt, mine, lock: false }; });
    html = `<div class="rx-tools">${seg('all')}${sort('人数の多い順')}${diffs('MASTER', true)}</div><ol class="rx-list">${rows.map((r) => `<li class="rx-row rx-tap">${art(r.s)}<div class="rx-mid"><p class="rx-song">${esc(full(r.s))}</p><p class="rx-top"><i class="rx-crown">1位</i>${ava(r.top)}<span class="rx-name">${esc(r.top.name)}</span><b class="rx-pt">${n(r.score)}</b></p></div><div class="rx-side"><p class="rx-me${r.mine ? (r.mine === 1 ? ' top' : '') : ' none'}">${r.mine ? `<b>${r.mine}</b>位` : 'まだ'}</p><p class="rx-cnt">${r.cnt}人</p></div></li>`).join('')}</ol>`;
  }
  if (view === 'recent') {
    const when = ['3分前', '18分前', '42分前', '1時間前', '2時間前', '2時間前', '4時間前', '6時間前', '9時間前', 'きのう', 'きのう', 'きのう', '12/22', '12/22', '12/21', '12/21'];
    const ds = ['MASTER', 'HELL', 'EXPERT', 'MASTER', 'HARD', 'SINGULARITY', 'MASTER', 'EXPERT'];
    const rows = when.map((w, i) => ({ w, p: PEOPLE[[1, 0, 6, 2, 9, 0, 4, 3, 11, 5, 1, 7][i % 12]], s: songs[(i * 7 + 3) % songs.length], d: ds[i % 8], score: 998000 - Math.floor(rnd() * 90000), place: [1, 2, 5, 3, 9, 1, 3, 4][i % 8] }));
    html = `<div class="rx-tools">${seg('recent')}${sort('全難易度')}</div><ol class="rx-list">${rows.map((r) => `<li class="rx-row rx-rec rx-tap"><button type="button" class="rx-who">${ava(r.p, true)}</button><div class="rx-mid"><p class="rx-line1"><span class="rx-name u">${esc(r.p.name)}</span><span class="rx-when">${r.w}</span></p><p class="rx-song s">${esc(full(r.s))}</p><p class="rx-line3"><b style="color:${DF[r.d]}">${r.d}</b><b class="rx-pt">${n(r.score)}</b><span class="rx-place${r.place === 1 ? ' top' : ''}">${r.place}位</span></p></div>${art(r.s)}</li>`).join('')}</ol>`;
  }
  if (view === 'people') {
    const rows = PEOPLE.map((p, i) => ({ p, songs: 92 - i * 6, ones: [31, 22, 14, 9, 6, 5, 3, 2, 1, 1, 0, 0][i], w: ['18分前', '3分前', '1時間前', '6時間前', '4時間前', 'きのう', '42分前', 'きのう', '12/21', '2時間前', '12/19', '9時間前'][i], me: i === ME }));
    html = `<div class="rx-tools">${seg('people')}${sort('曲数の多い順')}</div><ol class="rx-list">${rows.sort((a, b) => 0).map((r) => `<li class="rx-row rx-person rx-tap${r.me ? ' mine' : ''}">${ava(r.p, true)}<div class="rx-mid"><p class="rx-name l">${esc(r.p.name)}${r.me ? '<small>あなた</small>' : ''}</p><p class="rx-sub">最後の記録 ${r.w}</p></div><div class="rx-num"><small>曲</small><b>${r.songs}</b></div><div class="rx-num"><small>1位</small><b class="${r.ones ? 'gold' : ''}">${r.ones}</b></div></li>`).join('')}</ol>`;
  }
  if (view === 'person') {
    const p = PEOPLE[1]; const ds = ['MASTER', 'EXPERT', 'MASTER', 'HELL', 'MASTER', 'HARD', 'EXPERT', 'MASTER'];
    const rows = songs.slice(2, 22).map((s, i) => { const score = 996000 - Math.floor(rnd() * 60000); const k = [-1, 0, 1, -1, 0, 1, -1, 1][i % 8]; return { s, d: ds[i % 8], score, place: [1, 2, 5, 1, 3, 4, 2, 6][i % 8], win: k > 0, gap: k ? 900 + Math.floor(rnd() * 24000) : 0 }; });
    html = `<div class="rx-phead">${ava(p, true)}<div class="rx-mid"><p class="rx-pname">${esc(p.name)}</p><p class="rx-sub">Lv.39　最後の記録 3分前</p></div><div class="rx-num"><small>曲</small><b>86</b></div><div class="rx-num"><small>1位</small><b class="gold">22</b></div></div><div class="rx-tools rx-ptools"><div class="rx-seg four">${[['a', '全部', 143], ['b', '負けている', 58], ['c', 'まだの曲', 41], ['d', '勝っている', 44]].map(([k, l, c]) => `<button type="button" data-rhythm-event-phase="${k}" ${k === 'a' ? 'data-rhythm-event-phase-active="1"' : ''}>${l}<small>${c}</small></button>`).join('')}</div></div><ol class="rx-list">${rows.map((r) => `<li class="rx-row rx-ps rx-tap">${art(r.s)}<div class="rx-mid"><p class="rx-song">${esc(full(r.s))}</p><p class="rx-line3"><b style="color:${DF[r.d]}">${r.d}</b><b class="rx-pt">${n(r.score)}</b><span class="rx-place${r.place === 1 ? ' top' : ''}">${r.place}位</span></p></div><div class="rx-vs ${r.gap ? (r.win ? 'win' : 'lose') : 'none'}">${r.gap ? `<small>${r.win ? '勝っている' : '負けている'}</small><b>${r.win ? '+' : '−'}${n(r.gap)}</b>` : '<small>あなたは</small><b>まだ</b>'}</div></li>`).join('')}</ol>`;
        const h = main.querySelector(':scope>header>h2'); h.dataset.o = h.dataset.o || h.textContent; h.textContent = '全国ランキング';
  }
  box.innerHTML = html; box.classList.add('rx'); box.dataset.v = view; box.scrollTop = 0;
  if (!document.getElementById('rx-css')) {
    const H = 'html[data-mh-refresh] main[data-rhythm-ranking] .rx'; const st = document.createElement('style'); st.id = 'rx-css';
    st.textContent = `
.rx.rx{padding:0 10px 12px!important}
.rx-tools{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:6px;padding:8px 0;background:#171031}
.rx-seg{display:flex;flex:1 1 0;gap:4px;min-width:0}.rx-seg button{flex:1 1 0;min-width:0;min-height:44px;font-size:12px;font-weight:900;white-space:nowrap;padding:0 2px}.rx-seg small{display:block;font-size:11px;line-height:1.1;opacity:.85;font-variant-numeric:tabular-nums}
.rx-sort.rx-sort{flex:0 0 auto;min-height:44px;padding:0 10px!important;font-size:11px}.rx-sort span{white-space:nowrap}
.rx-diffs{flex:1 0 100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}${H} .rx-diffs button{min-height:44px;font-size:11px;font-weight:900;white-space:nowrap}.rx-long{display:inline-block;letter-spacing:-.04em}
.rx-list{display:block}.rx-row{position:relative;display:grid;align-items:center;gap:0 10px;min-height:62px;padding:6px 12px 6px 4px;box-shadow:inset 0 -1px 0 #4b3f7c;grid-template-columns:46px minmax(0,1fr) auto;color:#f6f0ff}
.rx-tap::after{content:"";position:absolute;right:0;bottom:3px;border:5.5px solid transparent;border-right-color:#e0ad45;border-bottom-color:#e0ad45}
.rx-art{position:relative;display:block;width:46px;height:46px}.rx-art img{width:46px;height:46px;object-fit:cover;border-radius:4px;border:1px solid #0a0618;box-shadow:0 0 0 1px #8d80c4}
.rx-mid{min-width:0}.rx-song{font-size:14px;font-weight:900;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff;text-shadow:0 1px 2px #0009}.rx-song.s{font-size:13px;color:#d9cff6}
.rx-top,.rx-line1,.rx-line3{display:flex;align-items:center;gap:6px;min-width:0;line-height:1.3}.rx-top{margin-top:2px}
.rx-crown{flex:none;font-style:normal;font-size:10px;font-weight:900;color:#3a2605;background:#f0c55e;padding:1px 4px;border-radius:2px}
.rx-ava{flex:none;width:22px;height:22px;object-fit:contain}.rx-ava.big{width:42px;height:42px}
.rx-name{min-width:0;font-size:12px;font-weight:700;color:#d9cff6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rx-name.l{font-size:14px;font-weight:900;color:#fff}.rx-name.l small{margin-left:6px;font-size:11px;color:#ffe09a}.rx-name.u{font-size:14px;font-weight:900;color:#fff;text-decoration:underline;text-decoration-color:#8d80c4;text-underline-offset:3px}
.rx-pt{font-size:15px;font-weight:900;color:#ffe09a;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #000b}.rx-top .rx-pt{margin-left:auto;font-size:14px}
.rx-side{width:44px;text-align:right}.rx-me{font-size:11px;font-weight:900;color:#fff;line-height:1.1}.rx-me b{font-size:20px;font-variant-numeric:tabular-nums}.rx-me.top{color:#ffd65c}.rx-me.none{font-size:13px;color:#a99cd6;line-height:22px}.rx-cnt{margin-top:2px;font-size:11px;font-weight:700;color:#b9aede;font-variant-numeric:tabular-nums}
.rx-rec{grid-template-columns:44px minmax(0,1fr) 46px;padding-right:16px;min-height:70px}.rx-who{width:44px;height:44px;display:grid;place-items:center}.rx-when{margin-left:auto;flex:none;font-size:11px;font-weight:700;color:#b9aede}.rx-line3{font-size:11px;font-weight:900}.rx-line3>b:first-child{min-width:52px}
.rx-place{font-size:12px;font-weight:900;color:#e6defc}.rx-place.top{color:#ffd65c}
.rx-person{grid-template-columns:44px minmax(0,1fr) 38px 34px}.rx-num{text-align:right;white-space:nowrap}.rx-num b{display:block;line-height:1.1;font-size:20px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}.rx-num b.gold{color:#ffd65c}.rx-num small{display:block;line-height:1.1;font-size:11px;color:#b9aede;font-weight:700}.rx-sub{font-size:11px;color:#b9aede;font-weight:700}
.rx-row.mine{background:linear-gradient(90deg,#7363c4,#4a3d8c);box-shadow:inset 4px 0 0 #ffd65c,inset 0 -1px 0 #4b3f7c;padding-left:8px}.rx-row.mine .rx-sub,.rx-row.mine small{color:#ece5ff}
.rx-phead{display:grid;grid-template-columns:56px minmax(0,1fr) auto auto;gap:0 12px;align-items:center;margin:8px 0 0;padding:6px 10px;background:#0003;box-shadow:inset 0 0 0 1px #6d5fb0}.rx-phead .rx-ava{width:54px;height:54px}.rx-pname{font-size:18px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rx-ptools .rx-seg{flex-basis:100%}.rx-ptools .rx-sort{margin-left:auto}
.rx-vs{width:74px;text-align:right;line-height:1.2}.rx-vs small{display:block;font-size:10px;font-weight:700;color:#b9aede}.rx-vs b{font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}.rx-vs.lose b{color:#ff9d9d}.rx-vs.win b{color:#8feac6}.rx-vs.none b{color:#a99cd6;font-size:13px}
@media(orientation:landscape){.rx.rx{padding:0 12px 6px!important}.rx-tools{flex-wrap:nowrap;padding:5px 0}.rx-seg{flex:0 0 212px}.rx-diffs{flex:1 1 0;order:1;grid-template-columns:repeat(6,minmax(0,1fr)) auto auto;display:flex}.rx-diffs button{flex:1 1 0;min-width:0;padding:0 1px!important;font-size:10px!important;letter-spacing:-.03em}.rx-diffs button:last-child{flex:0 0 80px}.rx-sort{order:2}.rx-tools:not(:has(.rx-diffs)) .rx-sort{margin-left:auto}
.rx-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px}.rx-row{min-height:58px;padding-block:4px}.rx-rec{min-height:62px}
.rx-ptools .rx-seg{flex:1 1 auto}.rx-ptools .rx-seg button{display:flex;align-items:center;justify-content:center;gap:5px}.rx-phead{margin-top:5px;padding:3px 10px}.rx-phead .rx-ava{width:42px;height:42px}}`;
    document.head.appendChild(st);
  }
  return 'ok';
}
