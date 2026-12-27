// 全画面の一新 H組(助手ライフ)。印 homeRefreshOn が入の端末だけ。考え方は「桃色の石の家」:
// ・家の骨組み(上の梁・部屋の窓台・土台・タブ)と押す物は石。石の色は助手ライフだけ桃がかった灰。部屋の中は、壁紙・木の床・灯りのまま(石を持ち込まない)
// ・主役は助手と部屋。部屋の場面を画面の端から端まで使い、押す物は下の窓台に集める(前は6つの箱に分かれていた)
// ・留守の部屋は、いまいる場所が見える石の窓にする(前は空の部屋に小さな札だけ)
// ・家の8部屋は、どの部屋にも顔を出す。留守の部屋は行き先の絵。数字・台詞・行き先は今の物をそのまま渡してもらう(ここでは決めない・保存しない)
const RFL_MARKS = Object.freeze({ mua: 'bond', kiki: 'star', momosuke: 'note', dra: 'paw', atsu: 'crown', kyuko: 'note', sorashido: 'gem', erubin: 'attack' });
// 行き先の絵(今ある絵だけ・人物の写っていない物。施設の看板の絵は人物が大きく、一緒にいる助手と見間違える)
const RFL_PLACE_ART = Object.freeze({ cafe: 'images/story-bg/monhero_town.jpg', library: 'images/story-bg/bq2_bg_library.jpg', market: 'images/story-bg/bq_town_shop.jpg', clinic: 'images/story-bg/bq3_bg_island_inn.jpg',
  home: 'images/story-bg/bq_room.jpg', battle: 'images/home-refresh/home/battle-scene.webp', studio: 'images/home-refresh/home/beat-scene.webp', cardroom: 'images/story-bg/bq_inn_room.webp',
  ranch: 'images/story-bg/monsuc_farm.webp', temple: 'images/home/temple-altar.webp' });
const rflPlaceArt = (place, look = 'noon') => {
  if (RFL_PLACE_ART[place]) return mhSmallArt(RFL_PLACE_ART[place]);
  const view = ASSISTANT_LIFE_VIEW[look] || ASSISTANT_LIFE_VIEW.noon;
  return mhSmallArt(place === 'hill' || place === 'garden' ? view[1] : view[0]);
};
const rflPaper = (id, color) => {
  const mark = GAME_MARKS[RFL_MARKS[id] || 'bond'];
  const g = mark[2].replace(/ class="[^"]*"/g, '');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><g fill="${color}" fill-opacity=".2"><g transform="translate(5 5) scale(.8)">${g}</g><g transform="translate(37 37) scale(.8)">${g}</g></g></svg>`)}")`;
};

const RFL_FLOOR = (() => {
  const lines = [];
  for (let i = -14; i <= 14; i++) lines.push(`<path d="M${200 + i * 26} 0 ${200 + i * 78} 100" stroke="#7a4a2b" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`);
  for (const [i, y] of [[-6, 30], [-5, 62], [-4, 18], [-3, 78], [-2, 40], [-1, 12], [0, 66], [1, 28], [2, 84], [3, 46], [4, 16], [5, 70], [6, 36]]) { const a = 26 + 52 * y / 100; lines.push(`<path d="M${200 + i * a} ${y}h${a}" stroke="#7a4a2b" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`); }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 100" preserveAspectRatio="none" fill="none">${lines.join('')}</svg>`)}")`;
})();
const RFL_WOOD = 'linear-gradient(#ffdcae2e,#0000 18%,#0004),repeating-linear-gradient(0deg,#0000 0 25px,#2b120a8c 25px 26.500px,#ffd9a81f 26.500px 27.500px),linear-gradient(90deg,#7a4731,#8d563b 30%,#744330 65%,#865138)'; // 梁・窓台・土台の木(広い面に石の模様を敷くと布に見えるので、石は押す物と縁だけ)
// 出す大きさまで縮めた写しを <img> で出す(canvas のまま置くと1枚ずつ別の層になり、動く物の多い助手ライフでは重くなる)。写しは元の絵と大きさごとに1枚だけ持つ
const RFL_PICS = new Map();
const rflPic = (src, px, cut = null, small = false) => { // cut … [上, 下] 使う縦の範囲(0〜1)。見えない所まで持たない
  const key = `${px}${small ? 's' : ''}|${cut ? cut.map(v => v.toFixed(3)).join() : ''}|${src}`, fit = cut ? null : faceFitOf(src, small); // 助手の顔は頭の大きさと位置をそろえて写す
  if (!RFL_PICS.has(key)) RFL_PICS.set(key, new Promise((done) => {
    const image = new Image(); image.decoding = 'async';
    image.onload = () => { try {
      const y0 = cut ? Math.round(image.naturalHeight * cut[0]) : 0, h0 = cut ? Math.max(1, Math.round(image.naturalHeight * cut[1]) - y0) : image.naturalHeight;
      const k = Math.min(1, px / Math.max(1, h0));
      if (k === 1 && !cut && !fit) { done(src); return; }
      const c = document.createElement('canvas'); c.width = fit ? faceFitSide(image, px, fit) : Math.max(1, Math.round(image.naturalWidth * k)); c.height = fit ? c.width : Math.max(1, Math.round(h0 * k));
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; if (fit) faceFitDraw(g, image, c.width, fit); else g.drawImage(image, 0, y0, image.naturalWidth, h0, 0, 0, c.width, c.height);
      c.toBlob((b) => { done(b ? URL.createObjectURL(b) : src); c.width = c.height = 0; }, 'image/webp', 0.9);
    } catch (_) { done(src); } };
    image.onerror = () => { RFL_PICS.delete(key); done(src); };
    image.src = src;
  }));
  return RFL_PICS.get(key);
};
function RfLifePic({ src, px, cut = null, small = false, ...rest }) { // cut … [上, 下] 使う縦の範囲(rflPic と同じ)。出す高さは呼ぶ側が合わせる
  const [url, setUrl] = React.useState(null);
  React.useEffect(() => { let live = true; if (src) rflPic(src, px, cut, small).then(u => { if (live) setUrl(u); }); return () => { live = false; }; }, [src, px, cut && cut[1], small]);
  return <img alt="" draggable={false} decoding="async" {...rest} src={url || undefined} style={{ ...(rest.style || {}), ...(url ? {} : { opacity: 0 }) }}/>;
}
const rflDpr = () => Math.min(2, Math.max(1, (typeof window !== 'undefined' && Number(window.devicePixelRatio)) || 1));
// 立ち絵1人: 見えている範囲だけを、出す大きさの2倍までの写しで出す(置き場所と見え方は AssistantLifeRoomFigure のまま)
// hop … 押した時の反応(表情 e・番号 n)。新しい表情は、切り出しが済むまで前の絵のまま待つ(消えて見えない)
function RfLifeFigure({ who, src: src0, p, look, onPress = null, hop = null }) {
  const src = hop ? assistantFullImage(who, hop.e) : src0;
  const c0 = Math.max(0, p.clip[0]), c1 = Math.max(0, p.clip[1]), h = Math.max(1, p.height), h2 = Math.max(1, h - c0 - c1);
  const t = Math.min(0.98, Math.max(0, Math.round(c0 / h * 200) / 200)), b = Math.max(t + 0.01, Math.min(1, Math.round((1 - c1 / h) * 200) / 200));
  const px = Math.max(64, Math.ceil(h2 * rflDpr() / 64) * 64); // 大きさは64刻み(少し変わるたびに作り直さない)
  const [url, setUrl] = React.useState(null);
  React.useEffect(() => { let live = true; rflPic(src, px, [t, b]).then(u => { if (live) setUrl(u); }); return () => { live = false; }; }, [src, px, t, b]);
  const n = hop ? hop.n : 0;
  if (!url) return null;
  if (!url.startsWith('blob:')) return <AssistantLifeRoomFigure who={who} src={url} p={p} look={look} onPress={onPress} hop={n}/>;
  const top = h * t, hh = h * (b - t), at = (f) => Math.max(0, Math.min(1, (f * h - top) / hh));
  return <AssistantLifeRoomFigure who={who} src={url} look={look} onPress={onPress} hop={n} p={{ ...p, top: p.top + top, height: hh, clip: [0, 0], fade: p.fade ? [at(p.fade[0]), at(p.fade[1])] : p.fade }}/>;
}
const RfLifeFace = ({ id, size = 44, className = '' }) => { const who = assistantById(id); return who ? <span className={`rfl-med${className ? ` ${className}` : ''}`} data-face-bg={who.imagePrefix} style={{ '--ac': who.accent || '#f472b6', width: size, height: size }}><RfLifePic src={assistantFaceSrc(who, null)} px={size > 48 ? 128 : 92} small={faceFitSmall(size)}/></span> : null; };
const rfMark = (t) => (homeRefreshOn() ? '' : t); // 題の頭の絵文字は、新しい見た目では付けない
// 部屋に置いた家具: 絵文字と同じ場所・同じ大きさの箱に、立体の絵を入れる
const rfLifeFurnArt = (f) => (homeRefreshOn() && f && f.itemId && itemMarkOf(f.itemId) ? <span className="rfl-furn"><ItemSeal id={f.itemId}/></span> : (f ? f.emoji : ''));
// 品物の絵(贈り物・家具)。印が切のときは今の絵文字のまま
const rfLifeItem = (x, cls = '') => (homeRefreshOn() && x && x.itemId && itemMarkOf(x.itemId) ? <ItemSeal id={x.itemId} className={cls}/> : (x ? x.emoji : ''));
// 部屋を歩くマスモン: 染めた子は出す大きさに焼いた1枚、染めていない子は縮めた写し(前は元の大きさの絵を小さく出していた)
function RfLifeMon({ t, size }) {
  const m = assistantMasmonMon(t.monster), colors = t.dye && Array.isArray(t.dye.colors) && t.dye.colors.some(Boolean) ? t.dye.colors : null;
  const px = Math.ceil(size * rflDpr() / 32) * 32, key = m && colors ? `${t.monster}|${colors.join(',')}|${px}` : '';
  const [url, setUrl] = React.useState(null);
  React.useEffect(() => { if (!key) return undefined; let live = true; setUrl(null); assistantMasmonPetBake(t.monster, m.imgUrl, colors, px).then(u => { if (live) setUrl(u || ''); }); return () => { live = false; }; }, [key]);
  if (!m) return null;
  if (key && url === '') return <AssistantMasmonPic t={t} size={size}/>; // 焼けなかったときは今までの出し方
  // 体の真ん中と同じ血統の大きさは、共通の部品(DyedMonsterImage)と同じ決め方でそろえる。向きの反転や影は外の箱に掛かるので、中の置き方とぶつからない
  const fit = { width: '100%', height: '100%', objectFit: 'contain', display: 'block' };
  const same = monsterArtScaleOf(t.monster, m.imgUrl, '', fit), place = monsterArtPlacementOf(m.imgUrl, true, same);
  const style = key ? monsterArtBakeStyle(t.monster, m.imgUrl, fit) : place ? monsterArtPlacementStyle(place, fit) : same ? { ...fit, transform: monsterArtScaleTransform(same) } : fit;
  return (<div style={{ width: size, height: size }}>
    {!key ? <RfLifePic src={m.imgUrl} px={Math.ceil(px * Math.max(1, same ? same.scale : 1) / 32) * 32} style={style}/> : url ? <img src={url} alt="" draggable={false} style={style}/> : null}
  </div>);
}
// 立体で組んで焼いた部屋(tools/ui/room-models/rooms.py)。絵がある助手だけ。無い助手は下の RfLifeRoomShell
//   tate / yoko = 背景(床と壁の境目は上から fl)・win = 窓の穴(この下に時間帯の景色を敷く)。見ている部屋の、その時間の1枚だけ読む
const RFL_ROOM_ART = Object.freeze({ imageDir: 'images/life-room', ids: ['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'] });
const RFL_ROOM_SHAPE = Object.freeze({ tate: { w: 640, h: 944, win: [63, 9.5, 30, 28] }, yoko: { w: 1000, h: 562, win: [70, 1.5, 20, 35] } });
const rflRoomArt = (id) => RFL_ROOM_ART.ids.includes(id) && homeRefreshOn();
const rflRoomSrc = (id, what, when) => `${RFL_ROOM_ART.imageDir}/${id}-${what}-${when}.webp`;
function RfLifeRoomArt({ id, W, H, floorY, look, asleep }) {
  const key = H > W * 1.1 ? 'tate' : 'yoko', A = RFL_ROOM_SHAPE[key], fl = 0.61;
  const k = Math.max(W / A.w, floorY / (A.h * fl), (H - floorY) / (A.h * (1 - fl))), w = A.w * k, h = A.h * k;
  const view = (ASSISTANT_LIFE_VIEW[look] || ASSISTANT_LIFE_VIEW.noon)[0], [l, t, ww, hh] = A.win;
  const when = look !== 'night' ? 'day' : asleep ? 'sleep' : 'night';
  return (<div aria-hidden="true" className="rfl-room" data-look={look} data-rfl-room={id}>
    <div style={{ left: (W - w) / 2, top: floorY - h * fl, width: w, height: h }}>
      <span style={{ left: `${l}%`, top: `${t}%`, width: `${ww}%`, height: `${hh}%` }}><RfLifePic src={mhSmallArt(view)} px={150}/></span>
      <img src={rflRoomSrc(id, key, when)} alt="" draggable={false} decoding="async"/>
    </div>
    {look === 'evening' || look === 'morning' || (asleep && look !== 'night') ? <i/> : null}
  </div>);
}
// 手前の台。天板の線(絵の上から 46%)を、助手の体が切れる高さに合わせる
const RfLifeDesk = ({ id, look, cx, top, w }) => { const ww = Math.round(w * 1.08), h = Math.round(ww * 360 / 680); return <img aria-hidden="true" className="rfl-desk" data-assistant-life-roomview-front="desk" src={rflRoomSrc(id, 'desk', look === 'night' ? 'night' : 'day')} alt="" draggable={false} decoding="async" style={{ left: Math.round(cx - ww / 2), top: Math.round(top - h * 0.46), width: ww, height: h }}/>; };
// 部屋の作り: 壁紙・腰壁・木の床・じゅうたん・石のわくの窓。床の線(floorY)と窓の場所は今までと同じ(模様替えの家具の位置が変わらない)
function RfLifeRoomShell({ id, W, H, topH, usable, floorY, look, wall, away = false }) {
  const who = assistantById(id), accent = (who && who.accent) || '#f472b6';
  const view = (ASSISTANT_LIFE_VIEW[look] || ASSISTANT_LIFE_VIEW.noon)[0];
  const ww = Math.round(Math.min(150, W * 0.33)), wh = Math.round(Math.min(150, usable * 0.32));
  return (<div aria-hidden="true" className="rfl-shell" data-look={look} data-who={id} style={{ '--ac': accent, '--w0': wall[0], '--w1': wall[1] }}>
    <i className="paper" style={{ height: floorY }}/>
    <i className="beam"/>
    <i className="dado" style={{ top: floorY - 58 }}/>
    <i className="floor" style={{ top: floorY }}/>
    <i className="rug" style={{ left: W * 0.08, width: W * 0.84, top: floorY + 10, height: Math.max(40, H - floorY - 18) }}/>
    {away ? null : <><span className="win" style={{ right: Math.round(W * 0.05), top: topH + Math.round(usable * 0.05), width: ww, height: wh }}><RfLifePic src={mhSmallArt(view)} px={150}/><i/><i/></span>
    {look !== 'night' ? <i className="ray" style={{ right: Math.round(W * 0.05), top: topH + Math.round(usable * 0.05) + wh - 8, width: ww * 1.5, height: Math.max(0, H - topH - usable * 0.05 - wh) }}/> : null}</>}
  </div>);
}

// 留守の部屋: 石の窓に、いまいる場所と本人が見える。away … { title, sub, place }(文は今までの物)
function RfLifeAway({ id, W, H, away, look, land }) {
  const who = assistantById(id);
  const src = who ? assistantFullImage(who, 'happy') : null;
  const [box, setBox] = React.useState(null);
  React.useEffect(() => { let live = true; setBox(null); if (!src) return undefined;
    (typeof assistantLifeStandBox === 'function' ? assistantLifeStandBox(src) : Promise.resolve(null)).then(b => { if (live) setBox(b || { t: 0, b: 1, l: 0, r: 1, ar: 0.7 }); });
    return () => { live = false; }; }, [src]);
  const x = Math.round(Math.max(14, W * 0.06)), w = W - x * 2, top = 12, h = Math.max(120, H - top - 34);
  const usable = Math.max(200, h * 1.22);
  const own = src ? assistantLifeSleepFaceOwn(src) : null;
  const lay = src && box ? assistantLifeRoomStandLayout([{ pid: id, who, src, own: !!own, face: own || assistantLifeRoomFaceOf(id, src), box }], w, usable, usable * 0.6, land, false, true, 0.14) : null;
  const p = lay && lay[0];
  const dy = p ? Math.round(h - (p.fade ? 14 : 34) - Math.min(p.frameBottom, p.top + p.height)) : 0;
  const plain = (t) => String(t || '').replace(/^[^\p{L}\p{N}]+/u, '');
  return (<>
    <div className="rfl-look" style={{ left: x, top, width: w, height: h }} data-rfl-look={away.place || ''}>
      <div className="in"><RfLifePic className="bg" src={rflPlaceArt(away.place, look)} px={256}/><i className={`tint t-${look}`}/>
        {p ? <div style={{ position: 'absolute', left: 0, right: 0, top: Math.max(dy, 6 - p.visTop) }}><RfLifeFigure who={who} src={src} p={p} look={look}/></div> : null}
      </div>
    </div>
    <div className="rfl-sign" data-assistant-life-roomview-away data-assistant-life-roomview-away-hero>
      {(away.ids || []).filter(x => x !== id).length ? <em>{away.ids.filter(x => x !== id).slice(0, 3).map(x => <RfLifeFace key={x} id={x} size={36}/>)}</em> : null}{away.label === '' ? null : <small>お出かけ中</small>}<b>{plain(away.title)}</b>{away.sub ? <span>{away.sub.split(' ・ ').map((t, i) => <i key={i}>{t}</i>)}</span> : null}
    </div>
  </>);
}

// フレンドの家: 石の窓に、その家にいる助手が見える(部屋の留守と同じ窓)
const RfLifeGuestWindow = ({ box, ids, name, count }) => (
  <div data-alf-scene style={{ position: 'relative', height: box.wide ? box.h : Math.min(box.h, 330), overflow: 'hidden' }}>
    <i className="rfl-wall"/>
    <RfLifeAway id={ids[0] || 'mua'} W={box.wide ? box.w : box.w + 24} H={box.wide ? box.h : Math.min(box.h, 330)} look={assistantLifeTimeLook()} land={box.wide} away={{ title: `${name}さんの家`, sub: `家に${count}人`, place: 'home', ids, label: '' }}/>
  </div>);
// 町: いる助手は顔の石、ほかの場所は絵の札
const RfLifePeople = ({ title, ids, nameOf, doingOf, onRoom }) => (
  <div className="rfl-people" data-assistant-life-town-here><b>{title}</b>
    <div>{ids.map(id => <button key={id} type="button" aria-label={`${nameOf(id)}の部屋へ`} onClick={() => onRoom(id)} data-assistant-life-town-room={id}><RfLifeFace id={id} size={58}/><b>{nameOf(id)}</b><small>{doingOf(id) || '　'}</small></button>)}</div>
  </div>);
const RfLifePlaces = ({ list, at, word, chip, look, onSee }) => (
  <div className="rfl-places" data-assistant-life-town-others>{list.map(p => (
    <button key={p} type="button" onClick={() => onSee(p)} data-assistant-life-town-see={p}>
      <RfLifePic src={rflPlaceArt(p, look)} px={150}/><span className="fc">{(at[p] || []).slice(0, 4).map(id => <RfLifeFace key={id} id={id} size={36}/>)}</span><span className="nm"><b>{word(p)}</b>{chip(p)}</span>
    </button>))}</div>);
// 知らせの1行を省かず全部出す。長いときは言葉の切れ目(「の」「が」「へ」の後ろ)で次の行へ送る
const rfLifeLine = (t) => <span className="rfl-line">{String(t).split(/(?<=さんの|が|・)/).map((w, i) => <span key={i}>{w}</span>)}</span>;
// ---- 助手ライフの音(2026-12-22 社長OK。audio/se-lf-*.mp3・対応表 docs/progress/se-renewal-2026-12-22/README.md) ----
//   新しい見た目の端末だけで鳴らす。鳴らしたら true(前の音を続けて鳴らすかを、呼ぶ側が見る)
const RFL_SE = ['lf-door', 'lf-door-s', 'lf-makeup', 'lf-grab', 'lf-put', 'lf-poke', 'lf-hush', 'lf-gift', 'lf-love', 'lf-like', 'lf-soso'];
const rfLifeSeOn = () => homeRefreshOn() && typeof SeKit !== 'undefined';
const rfLifeSe = (name, at = 0, ok) => { if (!rfLifeSeOn()) return false; SeKit.play(name, { scope: 'life', at, now: true, ok }); return true; };
const rfLifeSeOwn = () => (rfLifeSeOn() ? 'none' : undefined); // 自分の音を持つボタンの data-ui-se。共通のボタンの音と重ねない
// 贈れた時(保存が済んでから): 渡した音 → 0.8秒後に好みの反応。2人に贈った時は、1人でも好きなら「好き」、そうでなく1人でも苦手なら「苦手」。
//   仲良し度・友情Lvが上がった時の音は、Lvの演出の側で鳴らす(あとで出ることがあるので、ここには置かない)
const rfLifeSeGift = (likes) => { if (rfLifeSe('lf-gift')) rfLifeSe(likes.includes('like') ? 'lf-love' : likes.includes('bad') ? 'lf-soso' : 'lf-like', 800); };
let rflDoorEnd = 0; // 扉が開き終わる時刻。仲直りの音は扉のあとに
// 扉が開き終わったか。8部屋のマスモンの染色(1秒以上かかる計算)は、扉のあとに始める(同時だと扉の絵も音も止まる)。前の見た目ではいつも true
const rflDoorGate = { done: false, subs: new Set() };
const rfLifeDoorDone = (v) => { if (rflDoorGate.done === v) return; rflDoorGate.done = v; rflDoorGate.subs.forEach(f => f(v)); };
const useRfLifeDoorDone = () => {
  const [v, set] = React.useState(rflDoorGate.done);
  React.useEffect(() => { set(rflDoorGate.done); rflDoorGate.subs.add(set); return () => { rflDoorGate.subs.delete(set); }; }, []);
  return v || !rfLifeSeOn();
};
// 扉(2026-12-22 窓口の決め): 閉じたまま少し待ち、画面が落ち着いたら(描き直しが2回続けて50ms以内で来たら)絵と音を同時に始める。待つのは長くても0.3秒。
//   間に合わない時は、音なしで開けて先へ進む(途中から鳴らして追いつかない)。終わったら onDone。動きを減らす設定では扉が出ないので、待たず・鳴らさない
const RFL_DOOR = { long: 1200, short: 400, wait: 300, late: 50 };
const RfLifeDoor = ({ kind, onDone }) => {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!rfLifeSeOn()) return undefined;
    const box = ref.current && ref.current.parentElement, anims = box && box.getAnimations && !assistantMasmonReducedMotion() ? box.getAnimations({ subtree: true }) : [];
    const door = anims.find(a => a.effect && a.effect.target && a.effect.target.classList.contains('door')), dur = RFL_DOOR[kind];
    let live = true, raf = 0, done = null, from = 0, cap = null, last = 0, calm = 0, gone = false;
    const end = () => { done = setTimeout(() => { if (live) onDone(); }, dur); };
    if (!door) { end(); return () => { live = false; clearTimeout(done); }; }
    anims.forEach(a => a.pause());
    rflDoorEnd = Date.now() + RFL_DOOR.wait + dur;
    const open = () => {
      if (!live || gone) return; gone = true; cancelAnimationFrame(raf); clearTimeout(cap); clearTimeout(stuck);
      const inTime = calm >= 2 && performance.now() - from <= RFL_DOOR.wait;
      anims.forEach(a => a.play()); rflDoorEnd = Date.now() + dur; end();
      if (inTime) door.ready.then(() => { if (live) rfLifeSe(kind === 'long' ? 'lf-door' : 'lf-door-s', 0, () => performance.now() - door.startTime <= RFL_DOOR.late); }).catch(() => {});
    };
    const stuck = setTimeout(open, 1500); // 描き直しが来ない時も、必ず開ける
    const step = (t) => { if (!live || gone) return; if (!from) { from = performance.now(); cap = setTimeout(open, RFL_DOOR.wait); } // 扉が画面に出た時から数える
      calm = last && t - last <= 50 ? calm + 1 : 0; last = t; if (calm >= 2) open(); else raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => { live = false; cancelAnimationFrame(raf); clearTimeout(cap); clearTimeout(stuck); clearTimeout(done); };
  }, [kind]);
  return <i ref={ref} hidden/>;
};
const rfLifeSeStop = () => { rflDoorEnd = 0; if (typeof SeKit !== 'undefined') SeKit.stop('life'); };
// 仲直りの札が出た時。同じ時間帯の同じ2人では1回だけ(家へ戻るたびに鳴らさない)
const rflMendSaid = new Set();
const RfLifeMendSe = ({ k }) => {
  React.useEffect(() => {
    if (!rfLifeSeOn()) return undefined;
    let h = null;
    const t = setTimeout(() => { // 扉の時刻は、開いてから少し遅れて決まる
      if (rflMendSaid.has(k)) return;
      rflMendSaid.add(k); h = SeKit.play('lf-makeup', { scope: 'life', at: Math.max(0, rflDoorEnd - Date.now()), now: true });
    }, 60);
    return () => { clearTimeout(t); if (h) h.stop(); };
  }, [k]);
  return null;
};
// ---- 「見る」「贈る」「できごと」の場面(総点検7位・2026-12-23) ----
// 胸から上の絵だと、体が途中で消えて町に浮いて見えた。全身の絵(着ている服・笑顔)を、前と同じ顔の大きさの決まりで立たせ、足もとは手前の木の台と会話の窓の後ろに隠す
//   h … 全身画の高さが顔の長さ F の何倍か・top 頭のてっぺん・eye 目・chin 顎(絵の高さに対する割合)・x 顔の真ん中(幅に対する割合)。出し方: tools/assistant/life-fullbody-face.py
const RFL_FULL_FACE = Object.freeze({
  mua: { h: 19.99, top: 0.1093, eye: 0.2185, chin: 0.252, x: 0.5069 },
  momosuke: { h: 14.0, top: 0.0479, eye: 0.1939, chin: 0.2524, x: 0.4537 },
  kiki: { h: 11.76, top: 0.0604, eye: 0.2026, chin: 0.2568, x: 0.5448 },
  atsu: { h: 22.79, top: 0.0388, eye: 0.1286, chin: 0.1646, x: 0.4292 },
  kyuko: { h: 15.98, top: 0.0255, eye: 0.1294, chin: 0.1748, x: 0.5385 },
  sorashido: { h: 13.38, top: 0.0107, eye: 0.116, chin: 0.1773, x: 0.4361 },
  erubin: { h: 13.45, top: 0.0208, eye: 0.1044, chin: 0.1654, x: 0.4345 },
  erubin_sekiyuou: { h: 17.8, top: 0.0011, eye: 0.0906, chin: 0.1366, x: 0.4609 },
  sorashido_hosei: { h: 17.16, top: 0.0079, eye: 0.099, chin: 0.1447, x: 0.4402 },
  mua_halloween: { h: 19.43, top: 0.1081, eye: 0.219, chin: 0.2528, x: 0.4888 },
  momosuke_halloween: { h: 13.11, top: 0.0444, eye: 0.1769, chin: 0.2394, x: 0.4962 },
  kiki_halloween: { h: 16.38, top: 0.1093, eye: 0.2069, chin: 0.2569, x: 0.5056 },
  "mua_card-master": { h: 12.73, top: 0.0572, eye: 0.1544, chin: 0.2061, x: 0.5116 },
  kyuko_winter: { h: 18.86, top: 0.0099, eye: 0.1495, chin: 0.193, x: 0.5094 },
  kiki_twintail: { h: 15.34, top: 0.1477, eye: 0.2425, chin: 0.296, x: 0.4923 },
  mua_santa: { h: 15.96, top: 0.0949, eye: 0.2009, chin: 0.2523, x: 0.4599 },
  kiki_santa: { h: 14.64, top: 0.0962, eye: 0.1869, chin: 0.2429, x: 0.5485 },
  momosuke_santa: { h: 16.59, top: 0.0742, eye: 0.1839, chin: 0.2334, x: 0.6008 },
  sorashido_santa: { h: 14.71, top: 0.0036, eye: 0.1145, chin: 0.1702, x: 0.459 },
  atsu_santa: { h: 17.96, top: 0.0224, eye: 0.1131, chin: 0.1587, x: 0.4348 },
  erubin_santa: { h: 15.94, top: 0.0577, eye: 0.1038, chin: 0.1553, x: 0.5672 },
  kyuko_santa: { h: 12.47, top: 0.0755, eye: 0.1619, chin: 0.2276, x: 0.4616 },
});
// 場面だけの景色(人物なしの、描いた絵)。無い場所は行き先の絵の元の大きさ
const RFL_SCENE_ART = Object.freeze({ ...RFL_PLACE_ART, cafe: 'images/story-bg/bq3_bg_bell_town.jpg' });
const rflSceneArt = (place, look) => { if (RFL_SCENE_ART[place]) return RFL_SCENE_ART[place]; const v = ASSISTANT_LIFE_VIEW[look] || ASSISTANT_LIFE_VIEW.noon; return place === 'hill' || place === 'garden' ? v[1] : v[0]; };
// 1人ぶんの絵: 起きていて全身画と顔の点があれば全身。無ければ(ドラ=顔だけの絵・寝ている人)今までの立ち絵
const rflSceneItem = (pid, sleep) => {
  const who = assistantById(pid); if (!who) return null;
  const out = assistantWornOutfitName(who), name = ASSISTANT_FULLBODY_ART[out ? `${who.id}:${out}` : who.id], face = name && RFL_FULL_FACE[name];
  if (face && !sleep) return { pid, who, full: face, src: assistantFullBodyImage(who, 'happy') };
  const s = assistantFullImage(who, sleep ? 'normal' : 'happy'), src = sleep ? assistantLifeSleepSrc(pid, s) : s;
  return { pid, who, sleep, src, face: assistantLifeStandFace(pid, src) };
};
// 置き場所(px)。W×H=場面・G=台の上の線・top=上の帯の下。顔の大きさ F は全員同じ。頭のてっぺんは同じ高さにそろえ(背の高い人だけ少し上)、足もと(絵の下の端)は必ず台より下
const rflSceneLay = (items, W, H, G, top) => {
  const n = items.length, land = W > H;
  const box = items.map(x => x.full ? { h: x.full.h, up: x.full.top * x.full.h, w: x.full.h * x.ar, x: x.full.x }
    : (() => { const vh = assistantLifeStandVisH(x.face, 1), ih = vh / (x.box.b - x.box.t); return { h: x.box.b * ih, up: (x.box.t + (x.face.top || 0) * (x.box.b - x.box.t)) * ih, w: ih * x.box.ar, x: (x.box.l + x.box.r) / 2, l: x.box.l, r: x.box.r }; })());
  const vis = box.map(b => b.w * ((b.r ?? 1) - (b.l ?? 0))), ov = 0.3; // となりと重なってよい割合(細いほうの幅に対して)
  let need = vis.reduce((a, w) => a + w, 0); for (let i = 1; i < n; i++) need -= ov * Math.min(vis[i - 1], vis[i]);
  const up = Math.max(...box.map(b => b.up)), cap = land ? (G - top - 6) / (up + 5.2) : H * ({ 1: 0.062, 2: 0.05, 3: 0.044, 4: 0.038 }[Math.min(4, n)]);
  const F = Math.max(12, Math.min(cap, (W - 12) / need)), U = F * ASSISTANT_LIFE_STAND_FACE_LEN;
  const down = items.map((x, i) => (x.face && x.face.head ? null : (box[i].h - box[i].up) * F)).filter(v => v != null);
  const low = down.length ? Math.min(...down) : 0; // 頭のてっぺんから足もとまでが、いちばん短い人
  const T = Math.max(top + 6 + up * F, G + 10 - low, land ? 0 : Math.min(G - low + 10, H * 0.42));
  // 横: 端から順に、重なりを細いほうの ov 倍まで許して並べ、真ん中へ寄せる
  const gap = n > 1 ? Math.min(W * 0.05, Math.max(0, (W - 12 - need * F) / (n - 1))) : 0; let x = 0; const lefts = [];
  for (let i = 0; i < n; i++) { if (i) x += gap - ov * Math.min(vis[i - 1], vis[i]) * F; lefts.push(x); x += vis[i] * F; }
  const off = (W - x) / 2;
  return items.map((it, i) => {
    const b = box[i], h = b.h * F, dn = h - b.up * F, tall = Math.min(U * 0.5, Math.max(0, (dn - low) * 0.12)); // 背の高い人は少しだけ頭が上
    const head = it.face && it.face.head, y = head ? G - 10 - (it.box.b * (h / it.box.b)) : Math.max(top + 4, T - tall - b.up * F);
    return { left: off + lefts[i] - (b.l ?? 0) * b.w * F, top: y, width: b.w * F, height: it.full ? h : h / it.box.b, F, z: head ? 2 : 1 };
  });
};
function RfLifeSceneStage({ ids, sleepIds = [], place = 'home', look = 'noon', host = null, tall = false }) { // tall … 会話が下へ積み重なる場面(できごと)。台を高くして、窓に隠れないようにする
  const ref = React.useRef(null), [size, setSize] = React.useState({ w: 0, h: 0 }), [boxes, setBoxes] = React.useState({});
  React.useLayoutEffect(() => { const el = ref.current; if (!el) return undefined; const f = () => setSize(p => (p.w === el.clientWidth && p.h === el.clientHeight ? p : { w: el.clientWidth, h: el.clientHeight })); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  // 会話の窓(56-assistant-peer.jsx)を、場面のあいだだけ台の上へ置く
  React.useEffect(() => { const d = document.documentElement; d.setAttribute('data-rfl-scene', ''); return () => d.removeAttribute('data-rfl-scene'); }, []);
  const items = ids.slice(0, 4).map(pid => rflSceneItem(pid, sleepIds.includes(pid))).filter(x => x && x.src), key = items.map(x => x.src).join('|');
  React.useEffect(() => { let live = true; Promise.all(items.map(x => (x.full ? new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth / i.naturalHeight); i.onerror = () => r(0.4); i.src = x.src; }) : assistantLifeStandBox(x.src)))).then(v => { if (live) setBoxes(Object.fromEntries(items.map((x, i) => [x.src, v[i] || { t: 0, b: 1, l: 0, r: 1, ar: 0.7 }]))); }); return () => { live = false; }; }, [key]);
  const { w: W, h: H } = size, land = W > H, B = land ? (tall ? 150 : 126) : tall ? Math.round(Math.min(214, H * 0.27)) : 134, G = H - B, ready = W > 0 && items.every(x => boxes[x.src]);
  const lay = ready ? rflSceneLay(items.map(x => (x.full ? { ...x, ar: boxes[x.src] } : { ...x, box: boxes[x.src] })), W, H, G, land ? 50 : 88) : null;
  const room = place === 'home' && host && rflRoomArt(host);
  return (<div ref={ref} className="rfl-scene" data-rfl-scene-place={place}>
    {W > 0 && (room ? <RfLifeRoomArt id={host} W={W} H={H} floorY={Math.round(G * (land ? 0.8 : 0.72))} look={look} asleep={items.length > 0 && items.every(x => x.sleep)}/> : <><img className="bg" src={rflSceneArt(place, look)} alt="" draggable={false}/><i className={`tint t-${look}`}/></>)}
    {lay && items.map((x, i) => { const p = lay[i], c = Math.max(0.1, Math.min(1, Math.ceil((G + 20 - p.top) / p.height * 50) / 50)); /* 台に隠れる所は持たない */ return (<React.Fragment key={x.pid}>
      <i className="sh" style={{ left: p.left + p.width * 0.1, width: p.width * 0.8, top: G - 12 }}/>
      <span className="who" data-assistant-life-scene-stand={x.pid} data-assistant-life-scene-sleep={x.sleep ? '1' : '0'} data-assistant-life-scene-face={Math.round(p.F)} style={{ left: p.left, top: p.top, width: p.width, height: p.height, zIndex: p.z, filter: x.sleep ? 'brightness(.5) saturate(.6)' : undefined }}>
        <RfLifePic src={x.src} px={Math.ceil(p.height * c * rflDpr() / 64) * 64} cut={[0, c]} style={{ width: '100%', height: `${c * 100}%` }}/>
        {x.sleep && <AssistantLifeSleepEyes pid={x.pid} src={x.src} w={p.width} h={p.height} style={{ left: 0, top: 0 }}/>}
      </span></React.Fragment>); })}
    <i className="counter" style={{ height: B }}/>
  </div>);
}
// ---- 「修行を見る」(総点検14位・2026-12-23) ----
// ひとりで稽古: 牧場の石の円盤に、マスモンと稽古の相手(影)を大きく向かい合わせる。型を出すたびに踏みこみ、相手がのけぞる
function RfLifeSpar({ t, tech, k, solo = true }) {
  const ref = React.useRef(null), [size, setSize] = React.useState({ w: 0, h: 0 });
  React.useLayoutEffect(() => { const el = ref.current; if (!el) return undefined; const f = () => setSize(p => (p.w === el.clientWidth && p.h === el.clientHeight ? p : { w: el.clientWidth, h: el.clientHeight })); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  const m = assistantMasmonMon(t.monster), wide = m ? monsterArtBakeSpill(t.monster, m.imgUrl) : 1; // 尻尾の先までの幅。体の真ん中を円盤に合わせても、先が画面の端で切れない大きさまで
  const s = Math.round(Math.max(96, Math.min(size.w * 0.47, size.w * 0.52 / wide, (size.h - (size.h < 360 ? 84 : 110)) / 1.1, 260)));
  return (<div ref={ref} className={`rfl-spar${size.h && size.h < 360 ? ' low' : ''}`} data-amgc-solo style={{ '--s': `${s}px` }}>
    <RfLifePic className="bg" src={mhSmallArt('images/story-bg/monsuc_farm.webp')} px={420}/>
    {size.w > 0 && <><i className="dk a"/><i className="dk b"/>
      <span className={`mon a go${k % 2}`}><RfLifeMon t={t} size={s}/></span>
      <span className={`mon b go${k % 2}`} data-amgc-shadow><RfLifeMon t={{ ...t, dye: null }} size={s}/></span>{/* 影は色が見えないので、染めを待たずに出す */}
      <b className="nm a">{t.nick}</b><b className="nm b">稽古の相手</b></>}
    {tech && tech.name ? <div key={k} className="tech"><small>ひとりで型の稽古</small><b>{tech.name}</b></div> : null}
  </div>);
}
// 全体の枠: 上の石の帯 → 狙い → 舞台(残りの高さいっぱい)→ 木の台(操作・知らせ・結果)
const RfLifeTrain = ({ title, right, foe, aim, stage, ctl, note, result, onClose, match }) => (
  <div className="rfl-train" data-rfl-train={match ? 'match' : 'solo'}>
    <div className="top"><button type="button" data-amgc-close data-mh-back onClick={onClose}>← 戻る</button><b>{title}</b><small data-amgc-foe={foe}>{right}</small></div>
    <div className="aim" data-amgc-aim><small>狙い</small><p>{aim}</p></div>
    <div className="stg">{stage}</div>
    <div className="base">{ctl}{note ? <p className="note">{note}</p> : null}{result}</div>
  </div>);
// 友情: もうすぐ上がる2人。顔を大きく、あいだに点のゲージ
const RfLifePair = ({ s, nameOf, go, disabled, onGo, watch }) => (
  <div className="rfl-pair" data-assistant-life-friends-pair={s.pk}>
    <span className="fc"><RfLifeFace id={s.a} size={46}/><RfLifeFace id={s.b} size={46}/></span>
    <b className="nm"><span>{nameOf(s.a)}と</span><span>{nameOf(s.b)}</span></b>
    <i style={{ '--v': Math.max(0.03, s.rate) }}/><small><span>あと{s.need}でLv{s.nextLv}</span><span>「{s.nextName}」</span></small>
    <PlateButton thin={!watch} tone={watch ? 'pink' : 'gold'} wide disabled={disabled} onClick={onGo}>{go}</PlateButton>
  </div>);
// マスモン: 牧場の石の台に立つ。名前は下の札
const RfLifeStage = ({ t, owner, kind, name, sub, now, size, onOpen, low }) => (
  <div className={`rfl-stage${low ? ' low' : ''}`}>
    <RfLifePic className="bg" src={mhSmallArt('images/story-bg/monsuc_farm.webp')} px={420}/>
    <button type="button" className="mon" aria-label={`${name}を詳しく見る`} onClick={onOpen} style={{ width: size, height: size }}><AssistantMasmonPic t={t} size={size}/></button>
    {owner ? <RfLifeFace id={owner} size={low ? 44 : 56} className="own"/> : null}
    <div className="tag"><small>{kind}</small><b>{name}</b><span>{sub}</span>{now ? <em>{now}</em> : null}</div>
  </div>);

// 上の梁: 仲良し度(ハートの石に Lv)と、いまの様子
function RfLifeLintel({ lv, next, pts, cond, statusLine, away = false }) {
  const rate = next && Number.isFinite(pts) ? Math.max(0.04, Math.min(1, pts / Math.max(1, pts + next.remain))) : 1;
  const words = String(statusLine || '').split(' · ').map(x => x.replace(/^[^\p{L}\p{N}(]+/u, '')).filter(Boolean)
    .map((x, i) => (away && !i ? x.replace(/\([^)]*\)$/, '') : x)); // 留守のときの連れの名前は、窓の下の札に出ている
  return (<div className="rfl-lintel" data-assistant-life-room-head data-assistant-life-bond-road={lv != null ? lv : undefined}>
    {lv != null ? <span className="lv"><small>Lv</small><b>{lv}</b></span> : null}
    <div className="tx">
      {lv != null ? <div className="road"><b>仲良し度</b><i style={{ '--v': next ? rate : 1 }}/><span data-assistant-life-bond-road-remain={next ? next.remain : undefined}>{next ? `あと ${next.remain}` : '1番上'}</span></div> : null}
      <div className="now" data-assistant-life-room-where>{words.map((x, i) => <span key={i}>{x}</span>)}{cond}</div>
    </div>
  </div>);
}

// 円い石のボタン(贈る・誘う・今日の目標の4つ)。done … 済んだ石は刻印が光る
const RFL_SEALS = Object.freeze([['gift', '#ffb3d1'], ['friend', '#a9d8ff'], ['look', '#ffd9a0'], ['talk', '#ffb3d1']]); // 印と光の色(絵は CSS に1回だけ書く)
const RfLifeDisc = ({ mark, label, gain = '', done = false, className = '', ...rest }) => (
  <button type="button" data-m={mark} className={`rfl-disc${done ? ' done' : ''}${className ? ` ${className}` : ''}`} {...rest}>
    <span className="st"/><b>{label}</b>{gain ? <small>{gain}</small> : null}
  </button>);

// 部屋の窓台: 真ん中に主(話す)、左右に贈る・誘う、下に「もっと見る」
const RfLifeSill = ({ talk, give, canPlay, onPlay, open, onMore }) => (
  <div className="rfl-sill" data-assistant-life-room-acts>
    <RfLifeDisc mark="gift" label="贈る" gain={give.disabled ? '' : '仲良し度+'} onClick={give.on} disabled={!!give.disabled} data-assistant-life-room-act={give.k} data-assistant-life-room-do={give.k}/>
    <div className="mid">
      <PlateButton tone="pink" wide className="alu-go-plate" gain={talk.disabled ? '' : '仲良し度+'} onClick={talk.on} disabled={!!talk.disabled} data-alu-go data-assistant-life-room-act="invite" data-assistant-life-room-do="invite">{talk.label}</PlateButton>
      <button type="button" className="more" onClick={onMore} aria-expanded={open} data-assistant-life-room-more>{open ? '閉じる ▲' : 'もっと見る ▼'}</button>
    </div>
    <RfLifeDisc mark="friend" label="誘う" gain={canPlay ? 'ごほうび' : ''} onClick={onPlay} disabled={!canPlay} data-assistant-life-room-act="play" data-assistant-life-room-do="play"/>
  </div>);

// 家の、留守の部屋: 行き先の絵と本人の顔。行き先の短い名前は下の札
function RfLifeCellAway({ id, place, look, face }) {
  const who = assistantById(id);
  return (<>
    <RfLifePic className="rfl-out" src={rflPlaceArt(place, look)} px={92} aria-hidden="true"/>
    {who ? <span className="rfl-face" style={{ '--ac': who.accent || '#f472b6' }}><RfLifePic data-face-bg={who.imagePrefix} src={assistantFaceSrc(who, null)} px={92} small={faceFitSmall(face)} style={{ width: face, height: face }}/></span> : null}
  </>);
}

// 家のいちばん上: 次のごほうび(数を主役に)。guide … ももすけ / list … 助手の紹介を開く
const RfLifeReward = ({ rest, text, guide, onList }) => (
  <div className="rfl-lintel reward" data-assistant-life-house-head data-alu-next-reward>
    {guide ? <figure data-assistant-life-home-guide><RfLifePic src={ASSISTANT_ENTRY_ART.momosukeFace} px={84}/><figcaption>ももすけ</figcaption></figure> : null}
    <div className="tx"><div className="road"><b>次のごほうび</b>{rest != null ? <span>あと <big>{rest}</big></span> : null}</div><div className="now">{text}</div></div>
    {onList ? <PlateButton thin data-assistant-life-house-profile aria-label="助手の紹介を見る" onClick={onList}>紹介</PlateButton> : null}
  </div>);

// 家の土台: 主(見る)と、今日の目標の4つの石。済んだ石は刻印が金に光る
const RFL_GOAL_MARKS = Object.freeze({ watch: 'look', talk: 'talk', give: 'gift', play: 'friend' });
function RfLifeBase({ go, view, onKind, extra }) {
  const labels = typeof ASSISTANT_LIFE_GOAL_LABEL !== 'undefined' ? ASSISTANT_LIFE_GOAL_LABEL : {};
  const kinds = view ? (typeof ASSISTANT_LIFE_GOAL_KINDS !== 'undefined' ? ASSISTANT_LIFE_GOAL_KINDS : Object.keys(view.done || {})) : [];
  return (<div className="rfl-base">
    {go}
    {view ? <div data-alu-goal>
      <div className="hd"><b>今日の目標</b><span className="ct"><big>{Math.min(view.count, view.need)}</big>/{view.need}</span><small>{view.achieved ? '達成' : `4つのうち${view.need}つ`}{extra ? `　${extra}` : ''}</small></div>
      <div className="ds">{kinds.map(k => { const on = !!(view.done && view.done[k]);
        return <RfLifeDisc key={k} mark={RFL_GOAL_MARKS[k] || 'talk'} done={on} label={String(labels[k] || k).replace(/^[^\p{L}\p{N}]+\s*/u, '')} data-alu-goal-kind={k} onClick={() => onKind(k)}/>; })}</div>
    </div> : null}
  </div>);
}

// 部屋の札の言葉。塊(「おやつ屋さんで」「ひと休み」)の途中では折らない
const RfLifeSay = ({ parts }) => parts.map((x, i) => <React.Fragment key={i}>{i ? <wbr/> : null}<span className="whitespace-nowrap">{String(x).replace(/^[^\p{L}\p{N}]+/u, '')}</span></React.Fragment>);

const refreshHCss = () => `
${RF_H} .alu{--ls:#8d6473;--ld:#4a303b;--wood:#5b3626;background:linear-gradient(#2a1822c4,#160d14ed),var(--rf-st) 0 0/240px,#4a2f3b}
${''/* 上の帯・下のタブ: 桃の石の梁 */}
${RF_H} .alu-top{border:0;border-bottom:3px solid #e0ad45;background:${rfStone('#87536a', 40, 10, '#0000')}}
${RF_H} .alu-top .ti{color:#fff3e4;${RF_CARVE}}
${RF_H} .alu .alu-top .bk{border:2px solid transparent;border-radius:10px;color:#fff6ec;background:${rfStone('#a06a80', 120, 60)};box-shadow:0 0 0 1.5px #0a0d0c,0 2px 0 1.5px #3b2a12;${RF_CARVE}}
${RF_H} .alu-top .ck small{color:#f3dbe3}
${RF_H} .alu-tabs{gap:4px;padding-inline:max(5px,var(--mh-sa-left,0px)) max(5px,var(--mh-sa-right,0px));border:0;border-top:3px solid #e0ad45;background:#1d1119}
${RF_H} .alu .alu-tabs button{height:46px;margin-top:5px;border:2px solid transparent;border-radius:10px;color:#dcbfc9;background:linear-gradient(#0006,#0000 45%),#33202a;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #6b4756}
${RF_H} .alu .alu-tabs button.on{border:3px solid transparent;color:#fff1f6;background:${rfStone('#d0678f', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 2px 0 1.5px #5a3d12;text-shadow:0 0 7px #ff9cc4,0 1px 2px #000}
${''/* 札: 桃の石の縁 + 磨いた面(小さい字は石にじかに置かない) */}
${RF_H} .alu-card{border:3px solid transparent;border-radius:14px;background:linear-gradient(#2a1a23,#21141c) padding-box,var(--rf-st) 0 0/240px border-box,linear-gradient(#a37686,#6b4756) border-box;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #2c1a22}
${RF_H} .alu .alu-n{color:#e6cfd7}${RF_H} .alu [data-assistant-life-visit-why]{margin-top:5px!important}
${RF_H} .alu .alu-btn{border:2px solid transparent;border-radius:10px;color:#fff6ec!important;background:${rfStone('#a06a80', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12;${RF_CARVE}}
${RF_H} .alu .mhg-plate.thin:enabled{background:${rfStone('#a06a80', 150, 40)}}
${RF_H} .alu .mhg-plate.pink:enabled{background:${rfStone('#ee86b1', 20, 70)};color:#360a1f}
${RF_H} .alu .alu-btn:disabled{color:#a99aa0!important;background:#352a2f;box-shadow:inset 0 0 0 1.5px #55464c;text-shadow:none}
${RF_H} .alu-row .pic{background:#4a303b}
${RF_H} .alu-sheet{border:3px solid transparent;background:linear-gradient(#2a1a23,#1d1119) padding-box,${RF_GOLD}}
${RF_H} .alu-sheet .sh{border-bottom:2px solid #e0ad45}
${RF_H} [data-assistant-life-diary]>.mhl-sheet{border:3px solid #0000;background:linear-gradient(#2a1a23,#1d1119) padding-box,${RF_GOLD}}${RF_H} [data-assistant-life-diary-close]{border:2px solid #0000;color:#fff6ec;background:${rfStone('#7a4a5e', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}

${''/* ==== 部屋 ==== */}
${RF_H} [data-assistant-life-typed-room]:not([data-alu-wide]) .alu-main{padding:0;gap:0;background:none}
${RF_H} [data-assistant-life-typed-room]:not([data-alu-wide]) .alu-scene{border:0;border-radius:0;background:none}
${RF_H} [data-assistant-life-typed-room]:not([data-alu-wide]) .alu-main>:not(.alu-scene,.rfl-lintel,.rfl-sill){margin:10px 12px 0;flex:none}
${RF_H} [data-assistant-life-typed-room] .alu-main>:last-child:not(.rfl-sill){margin-bottom:10px!important}
${RF_H} [data-alu-wide] .alu-scene{border:0;border-radius:12px;box-shadow:0 0 0 3px #a37686,0 0 0 4.5px #0a0d0c}
.rfl-lintel{flex:none;display:flex;align-items:center;gap:10px;min-height:62px;padding:8px 12px 7px;background:${RFL_WOOD}}
.rfl-lintel>.lv{flex:none;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:50px;height:48px;color:#fff;line-height:1;text-shadow:0 1px 2px #7d1c47,0 0 2px #7d1c47}
.rfl-lintel>.lv::before{content:"";position:absolute;inset:0;background:url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 48"><path d="M25 46C9 34 2 26 2 15 2 7 8 2 14 2c5 0 9 3 11 7 2-4 6-7 11-7 6 0 12 5 12 13 0 11-7 19-23 31Z" fill="#e0ad45" stroke="#1b0d12" stroke-width="1.5"/><path d="M25 41C11 31 6 24 6 15 6 9 10 6 14 6c6 0 9 5 11 9 2-4 5-9 11-9 4 0 8 3 8 9 0 9-5 16-19 26Z" fill="#e0568f"/><path d="M9 15c0-4 2-6 5-6" fill="none" stroke="#ffc6dc" stroke-width="2.500" stroke-linecap="round"/></svg>')}") 0 0/100% 100% no-repeat}
.rfl-lintel>.lv>*{position:relative}.rfl-lintel>.lv small{font-size:10px;font-weight:900}.rfl-lintel>.lv b{font-size:20px;font-weight:900}
.rfl-lintel>.tx{flex:1;min-width:0;padding:5px 9px;border-radius:9px;background:#20131b;box-shadow:inset 0 1px 3px #000,0 1px 0 #ffffff2b}
.rfl-lintel .road{display:flex;align-items:center;gap:8px;font-size:13px;line-height:18px;white-space:nowrap}.rfl-lintel .road>i{flex:1;height:9px;border-radius:5px;background:#0d070a;box-shadow:inset 0 1px 2px #000,0 0 0 1px #7d5867;overflow:hidden}.rfl-lintel .road>i::before{content:"";display:block;width:calc(var(--v)*100%);height:100%;background:linear-gradient(#ffa9cb 45%,#e0568f 45%)}.rfl-lintel .road>span{font-size:13px;font-weight:900;color:#ffd977}
.rfl-lintel .now{display:flex;flex-wrap:wrap;align-items:center;gap:0 10px;min-height:16px;font-size:11px;line-height:16px;color:#f0dde4}
${''/* 部屋の作り */}
.rfl-shell,.rfl-shell>*{position:absolute;display:block}.rfl-shell{inset:0;overflow:hidden;isolation:isolate}
.rfl-shell>.paper{left:0;right:0;top:0;background:var(--pp),linear-gradient(var(--w0),var(--w1))}${Object.keys(RFL_MARKS).map((id) => `.rfl-shell[data-who="${id}"]{--pp:${rflPaper(id, ((typeof assistantById === 'function' && assistantById(id)) || {}).accent || '#f472b6')}}`).join('')}${RFL_SEALS.map(([m, c]) => `.rfl-disc[data-m="${m}"]>.st{background-image:${rfSeal(m, c)},${RF_DISC}}.rfl-disc.done[data-m="${m}"]>.st{background-image:${rfSeal(m, '#ffe28a')},${RF_DISC}}`).join('')}
.rfl-shell>.beam{left:0;right:0;top:0;height:10px;background:linear-gradient(#8a5636,#4e2c1c);box-shadow:0 4px 8px #0004}
.rfl-shell>.dado{left:0;right:0;height:58px;background:linear-gradient(#fff6,#fff0 4px),repeating-linear-gradient(90deg,#0000 0 62px,#0002 62px 63px,#fff5 63px 65px),linear-gradient(#f3dfd0,#d9b9a3);border-top:3px solid #b98a5b;box-shadow:0 -1px 0 #7d5432;box-sizing:border-box}
.rfl-shell>.floor{left:0;right:0;bottom:0;background:linear-gradient(#ffd9a83d,#2a120838),${RFL_FLOOR} 0 0/100% 100%,#bb8052;border-top:5px solid #6b4426}
.rfl-shell>.rug{border-radius:50%;background:radial-gradient(closest-side,#0000 82%,#ffe9c2 83% 87%,#0000 88%),color-mix(in srgb,var(--ac) 62%,#6b2f45);box-shadow:0 3px 0 #0003;opacity:.86}
.rfl-shell>.win{box-sizing:border-box;border-radius:80px 80px 8px 8px;padding:7px;background:var(--rf-st) 0 0/240px,#c3a3a9;box-shadow:0 0 0 1.5px #5d3f49,0 5px 8px #0004}
.rfl-shell>.win>img{width:100%;height:100%;object-fit:cover;border-radius:72px 72px 4px 4px;box-shadow:0 0 0 1.5px #5d3f49}
.rfl-shell>.win::after{content:"";position:absolute;left:50%;top:7px;bottom:7px;width:4px;margin-left:-2px;background:linear-gradient(90deg,#fff,#e4cdd2)}
.rfl-shell>.win>i{position:absolute;z-index:1;top:-4px;bottom:-4px;width:24%;background:repeating-linear-gradient(90deg,#ffc0d8 0 5px,#f08fb8 5px 9px);border-radius:14px 4px 22px 4px;left:-9px;box-shadow:0 2px 4px #0003}.rfl-shell>.win>i+i{left:auto;right:-9px;transform:scaleX(-1)}
.rfl-shell[data-look="night"]>.win>img{filter:brightness(.8)}
.rfl-shell>.ray{background:linear-gradient(#fff5cf66,#fff5cf00 80%);clip-path:polygon(34% 0,100% 0,70% 100%,0 100%)}
${RF_H} [data-assistant-life-typed-room] [data-assistant-life-roomview-front="desk"]>div:first-child{background:linear-gradient(#fff7ec,#f6d8dd 60%,#dba9b6)!important;height:22px!important;border-radius:9px!important}
${RF_H} [data-assistant-life-typed-room] [data-assistant-life-roomview-front="desk"]>div:nth-child(2){background:radial-gradient(9px 9px at 50% 0,#f6d8dd 95%,#0000) 0 0/18px 10px repeat-x,repeating-linear-gradient(90deg,#8a5a33 0 44px,#6b4426 44px 46px)!important}
.rfl-room,.rfl-room>*,.rfl-room>div>*{position:absolute}.rfl-room{inset:0;overflow:hidden;background:#5b3a30}.rfl-room>div>span{overflow:hidden}.rfl-room>div>span>img{display:block;width:100%;height:100%;object-fit:cover}.rfl-room>div>img{inset:0;width:100%;height:100%;max-width:none}.rfl-room[data-look="night"]>div>span>img{filter:brightness(.8)}
.rfl-room>i{inset:0;background:linear-gradient(#ff8a4a2e,#a8386a38)}.rfl-room[data-look="morning"]>i{background:linear-gradient(#fff0c01f,#ffd0b814)}.rfl-room[data-look="noon"]>i,.rfl-room[data-look="afternoon"]>i{background:#241a4a40}
.rfl-desk,.rfl-bed{position:absolute;max-width:none;pointer-events:none}.rfl-desk{z-index:1}${RF_H} .mhl-root:has([data-assistant-life-typed-room]) [data-assistant-life-typed-house] :is(.alu-scene,.alu-main){visibility:hidden}${RF_H} [data-assistant-life-roomview-masmon]:not(:has(img,canvas))>span{opacity:0}.rfl-room~[data-assistant-life-layout-item$=":front"]{z-index:2}.rfl-furn{display:block;width:1.25em;height:1.25em;filter:drop-shadow(0 .05em .04em #0007)}.rfl-room~:is([data-assistant-life-roomview-masmon],[data-assistant-life-roomview-mini]){z-index:3}.rfl-zz{position:absolute;color:#fff;font-weight:900;font-size:22px;line-height:1;text-shadow:0 1px 3px #0009}.rfl-zz small{font-size:15px;vertical-align:-6px}
${''/* 留守: 石の窓 */}
.rfl-look{position:absolute;box-sizing:border-box;padding:11px 11px 0;border-radius:46% 46% 0 0/34% 34% 0 0;background:linear-gradient(120deg,#fff6,#0000 40%,#0005),var(--rf-st) 0 0/240px,#a37f8b;box-shadow:0 0 0 1.5px #3a222c,0 8px 14px #0006}
.rfl-look>.in{position:relative;height:100%;overflow:hidden;border-radius:46% 46% 0 0/34% 34% 0 0;box-shadow:0 0 0 2.5px #e0ad45,0 0 0 4px #3a222c;background:#3a222c}
.rfl-look .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.rfl-look .tint{position:absolute;inset:0;background:radial-gradient(90% 70% at 50% 45%,#fff0,#2a122044)}.rfl-look .tint.t-night{background:#0a103066}.rfl-look .tint.t-evening{background:#ff8a3022}
.rfl-sign{position:absolute;left:14px;right:14px;bottom:8px;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:0 10px;padding:7px 12px 6px;border:3px solid transparent;border-radius:12px;color:#fff;background:linear-gradient(#2a1a23,#1d1119) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 8px #0008}
.rfl-sign small,.rfl-sign span{font-size:11px;font-weight:700;line-height:1.4;color:#f0dde4}.rfl-sign small{color:#ffb3d1}.rfl-sign b{font-size:16px;font-weight:900;line-height:1.4;white-space:nowrap}.rfl-sign span{display:flex;flex-wrap:wrap;justify-content:center;gap:0 10px}.rfl-sign i{font-style:normal}
${''/* 窓台 */}
.rfl-sill{flex:none;display:grid;grid-template-columns:84px minmax(0,1fr) 84px;align-items:end;gap:8px;padding:12px 8px 8px;border-top:3px solid #e0ad45;background:${RFL_WOOD}}
.rfl-sill>.mid{display:grid;gap:11px;align-content:end}
${RF_H} .alu .rfl-sill .mhg-plate{min-height:58px;flex-direction:column;gap:3px;padding:4px 8px 6px}
${RF_H} .alu .rfl-sill .more{min-height:44px;border:2px solid transparent;border-radius:10px;background:${rfStone('#6d4256', 60, 90, RF_IRON)};color:#fff1e2;font-size:13px;font-weight:900;${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c}
.alu .rfl-disc{display:flex;flex-direction:column;align-items:center;gap:0;padding:0;border:0;background:none;color:#fff6ec;line-height:1.25;-webkit-tap-highlight-color:transparent}
.rfl-disc>.st{width:72px;height:72px;margin-top:-26px;border-radius:50%;background-color:#6b4a3a;background-size:92%,102%;background-position:50%;background-repeat:no-repeat;box-shadow:inset 0 3px 5px #ffffff59,inset 0 -5px 8px #0007,0 0 0 3px #e0ad45,0 0 0 4.5px #0a0d0c,0 5px 0 4px #3b2a12}
.alu .rfl-disc>b{margin-top:9px;font-size:13px;font-weight:900;${RF_CARVE}}.alu .rfl-disc>small{font-size:10px;font-weight:700;color:#ffe3ec;text-shadow:0 1px 2px #000;white-space:nowrap}
.alu .rfl-disc:enabled:active>.st{transform:translateY(3px);box-shadow:inset 0 3px 7px #0009,0 0 0 3px #e0ad45,0 0 0 4.5px #0a0d0c}
.alu .rfl-disc:disabled>.st{filter:grayscale(.8);background-color:#3a3034;box-shadow:inset 0 2px 5px #0009,0 0 0 2px #55464c;opacity:.75}.alu .rfl-disc:disabled>b{color:#b7a6ad}
.alu .rfl-disc.done>.st{background-color:#c76d90;box-shadow:inset 0 3px 5px #fff6,inset 0 -5px 8px #0005,0 0 0 3px #ffe28a,0 0 0 4.5px #0a0d0c,0 0 12px 5px #ffb52e88}
${RF_H} [data-alu-wide] .rfl-lintel{border-radius:12px}${RF_H} [data-alu-wide] .rfl-sill{margin-top:auto;border-radius:12px}
${''/* ==== 家 ==== */}
${RF_H} [data-assistant-life-typed-house]:not([data-alu-wide]) .alu-main{padding:0;gap:0}
${RF_H} [data-assistant-life-typed-house]:not([data-alu-wide]) .alu-main>:not(.alu-scene,.rfl-lintel,.rfl-base){margin:12px 12px 0;flex:none}
${RF_H} [data-assistant-life-typed-house] .alu-main>:last-child{margin-bottom:14px!important}
${RF_H} [data-assistant-life-typed-house] .alu-scene{border:0;border-radius:0;background:linear-gradient(#f7b7a0,#ffd9c0 46%,#c98aa0)}
.rfl-lintel.reward figure{flex:none;display:grid;justify-items:center;margin:0}.rfl-lintel.reward figure img{width:42px;height:42px;object-fit:contain}.rfl-lintel.reward figcaption{font-size:10px;line-height:1.1;color:#fff;text-shadow:0 1px 2px #000}
.rfl-lintel.reward .road{justify-content:space-between}.rfl-lintel.reward .road big{font-size:20px;line-height:1}.rfl-lintel.reward .now{display:block}
${RF_H} .alu .rfl-lintel.reward .mhg-plate{flex:none;min-width:52px;padding:0 8px}
[data-rfl-house] .mhl-roof{left:0;right:0;background:linear-gradient(#0000 60%,#0005),repeating-linear-gradient(90deg,#0000 0 20px,#3a222c55 20px 21.5px),repeating-linear-gradient(0deg,#0000 0 9px,#3a222c99 9px 11px),var(--rf-st) 0 0/240px,#c1647f;box-shadow:none}
[data-rfl-house] .mhl-chim{background:var(--rf-st) 0 0/240px,#a37f8b;border-color:#3a222c}
[data-rfl-house] .mhl-hname{font-size:13px;line-height:18px;padding:1px 14px;border:2px solid transparent;border-radius:9px;color:#fff3e4;background:${rfStone('#87536a', 30, 20)};box-shadow:0 0 0 1.5px #0a0d0c}
[data-rfl-house] .mhl-frame{border-radius:0;background:var(--rf-st) 0 0/240px,#a37f8b;box-shadow:0 -3px 0 #e0ad45,0 -4.5px 0 #3a222c}
[data-rfl-house] .mhl-room{border-radius:7px;box-shadow:0 0 0 1.5px #3a222c}
[data-rfl-house] .mhl-room[data-assistant-life-room-v2="1"]:not([data-assistant-life-room-in=""]){box-shadow:0 0 0 2.5px #ffe28a,0 0 9px 3px #ffb52e99}
[data-rfl-house] .mhl-room :is(.fu,.off){display:none}[data-rfl-house] .mhl-room[data-assistant-life-room-in=""] .w{filter:none}
[data-rfl-house] .mhl-room[data-assistant-life-room-in=""] .win{display:none}
[data-rfl-house] .mhl-room .win{right:5px;top:50px;width:36%;height:34%;border:3px solid #c3a3a9;border-radius:20px 20px 3px 3px}
[data-rfl-house] .mhl-room .pl{left:0;right:0;top:0;padding:0;border:0;border-radius:0;text-align:center;font-size:12px;line-height:19px;color:#fff6ec;background:linear-gradient(#fff3,#0000 40%,#0004),var(--rf-st) 0 0/240px,#87536a;text-shadow:0 1px 2px #000}
[data-rfl-house] .mhl-room[data-assistant-life-room-v2="1"] .tag.tag,[data-rfl-house] .mhl-room .bb.bb{left:0;right:0;top:19px;bottom:auto;max-width:none;height:28px;display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;padding:0;border:0;border-radius:0;text-align:center;color:#fff;background:#21141c;box-shadow:0 1px 0 #fff3}
[data-rfl-house] .mhl-room :is(.tag.tag,.bb.bb) b{display:block;width:100%;white-space:normal;overflow:visible;font-size:11px;line-height:13px;font-weight:800;color:#fff}[data-rfl-house] .mhl-room .bb.bb b{color:#ffe9a6}
[data-rfl-house] .mhl-room .tag.tag small{margin:0;height:13px;line-height:13px;font-size:10px;color:#ffd3e2}[data-rfl-house] .mhl-room .tag.tag[data-assistant-life-room-tag-mark="1"] b{height:13px;overflow:hidden}
[data-rfl-house] .mhl-room .meet{left:auto!important;right:5px!important;top:5px!important;z-index:10;width:9px;height:9px;padding:0;overflow:hidden;font-size:0;box-shadow:0 0 6px 1px #4ade80}[data-rfl-house] .mhl-room .evm{left:2px!important;right:auto!important;top:50px!important;bottom:auto!important;z-index:10}[data-rfl-house] .mhl-room .evm[data-assistant-life-room-ev]{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;font-size:0!important;background:#d23b52;box-shadow:0 0 0 2px #ffe28a,0 1px 3px 2px #0008}[data-rfl-house] .mhl-room .evm[data-assistant-life-room-ev]::before{content:"!";font-size:13px;line-height:1;font-weight:900;color:#fff}[data-rfl-house] .mhl-liv[data-flat]{display:none}[data-rfl-house] .mhm-pet>b{display:none!important}
[data-rfl-house] .mhl-room .pp{left:auto;right:5%;bottom:5px}
.rfl-out{position:absolute;left:8%;top:50px;width:84%;height:calc(100% - 62px);box-sizing:border-box;object-fit:cover;border:3px solid #c3a3a9;border-bottom:0;border-radius:40px 40px 0 0;box-shadow:0 0 0 1.5px #5d3f49}
.rfl-face>img{box-sizing:border-box;border:2px solid var(--ac);border-radius:50%;object-fit:cover;background:#21141c;box-shadow:0 0 0 1.5px #21141c,0 3px 5px #0008}
.rfl-face{position:absolute;z-index:4;right:5%;bottom:5px;display:flex;justify-content:center;pointer-events:none}
[data-rfl-house] .pp>span>div:first-child>i,[data-rfl-house] .pp>span>img[data-assistant-life-roomview-sleep-eyes]{border-radius:50%!important}[data-rfl-house] .pp>span>div:first-child{border-radius:50%!important;box-shadow:0 0 0 1.5px #21141c,0 3px 5px #0008!important}
[data-rfl-house="yoko"] .mhl-room .tag.tag.tag,[data-rfl-house="yoko"] .mhl-room .bb.bb.bb{height:16px;flex-direction:row}[data-rfl-house="yoko"] .mhl-board{align-items:flex-start;justify-content:center}[data-rfl-house="yoko"] .mhl-board p{display:none}[data-rfl-house="yoko"] .rfl-out{top:36px;height:calc(100% - 47px)}[data-rfl-house="yoko"] .mhl-room .win{top:37px}[data-rfl-house="yoko"] .rfl-face,[data-rfl-house="yoko"] .mhl-room .pp{right:26%}[data-rfl-house="yoko"] .mhl-room .evm{top:36px!important}
${RF_H} .alu-scene:has([data-look="night"]){background:linear-gradient(#12142e,#2c2a55 60%,#5a3f63)}${RF_H} .alu-scene:has([data-look="evening"]){background:linear-gradient(#6b3a63,#ef8f6d 60%,#ffc79a)}
[data-rfl-house] .mhl-liv{border-radius:7px;background:repeating-linear-gradient(90deg,#0000 0 30px,#b98a5b2e 30px 32px),linear-gradient(#fbe6d3,#e5bfa6);box-shadow:0 0 0 1.5px #3a222c}
[data-rfl-house] .mhl-liv>span[aria-hidden]{display:none}[data-rfl-house] [data-assistant-life-living-name]{font-size:11px!important;color:#6b2f45!important}
[data-rfl-house] .mhl-board{border:3px solid transparent;border-radius:9px;background:linear-gradient(#2a1a23,#21141c) padding-box,var(--rf-st) 0 0/240px border-box,#a37f8b border-box}[data-rfl-house] .mhl-board b{font-size:12px;color:#ffd977}[data-rfl-house] .mhl-board p{padding:0;background:none;color:#fff;font-size:11px;font-weight:700}@media(max-width:350px){.mhl-house[data-rfl-house="tate"][data-assistant-life-house-typed] .mhl-board{padding-top:1px;padding-bottom:1px}.mhl-house[data-rfl-house="tate"][data-assistant-life-house-typed] .mhl-board b{line-height:1.15}.mhl-house[data-rfl-house="tate"][data-assistant-life-house-typed] .mhl-board p{margin-top:0;padding:0;line-height:1.2}}
[data-rfl-house] .mhl-door{border-color:#3a222c;background:radial-gradient(3px 3px at 80% 58%,#ffd977 95%,#0000),repeating-linear-gradient(90deg,#8b5a2b 0 9px,#6b4423 9px 10px);box-shadow:0 0 0 3px #c3a3a9,0 0 0 4.5px #3a222c}
.rfl-base{flex:none;display:grid;gap:12px;padding:12px 12px 10px;border-top:3px solid #e0ad45;background:${RFL_WOOD}}
${RF_H} .alu .rfl-base .mhg-plate{min-height:56px}
@media(orientation:portrait) and (max-height:640px){${RF_H} [data-assistant-life-typed-house] .rfl-base{gap:8px;padding:7px 10px 9px}${RF_H} .alu [data-assistant-life-typed-house] .mhg-plate,${RF_H} [data-assistant-life-typed-house] .rfl-base .mhg-plate.mhg-plate{min-height:46px}}
.rfl-base .hd{display:flex;align-items:baseline;gap:8px;padding:3px 10px;border-radius:8px;color:#fff;background:#20131b;box-shadow:inset 0 1px 3px #000,0 1px 0 #ffffff2b;font-size:13px;white-space:nowrap}.rfl-base .hd .ct{color:#ffd977}.rfl-base .hd big{font-size:20px;line-height:1.2;font-weight:900}.rfl-base .hd small{margin-left:auto;font-size:11px;color:#f0dde4}
.rfl-base .ds{display:grid;grid-template-columns:repeat(4,1fr);margin-top:11px}.rfl-base .rfl-disc>.st{width:58px;height:58px;margin-top:0}
${RF_H} [data-alu-wide] :is(.rfl-lintel,.rfl-base){border-radius:12px}
${rfLand('R .rfl-lintel.reward figure{display:none}R [data-assistant-life-typed-house] .alu-main{gap:8px}R .rfl-lintel.reward{padding-block:4px}R .rfl-base{gap:8px;padding:8px 10px 5px}R .alu .rfl-base .mhg-plate{min-height:46px}R .rfl-base .ds{margin-top:8px}R .rfl-base .rfl-disc>.st{width:42px;height:42px}R .alu .rfl-base .rfl-disc>b{margin-top:5px;line-height:1.1}R .rfl-base .hd big{font-size:16px}')}
${RF_H} .alu-chip:not(.ok){background:#3a2630;border-color:#8d6473;color:#ffe3ec}

.rfl-med{display:block;flex:none;box-sizing:border-box;border-radius:50%;overflow:hidden;border:2.5px solid var(--ac);background:#21141c;box-shadow:0 0 0 1.5px #21141c}.rfl-med>img{display:block;width:100%;height:100%;object-fit:cover}
.rfl-fc{display:flex}.rfl-fc>*+*{margin-left:-14px}${RF_H} .alu .alu-fv-row{column-gap:7px}${RF_H} .alu .alu-fv-row .mhg-plate{min-width:54px;padding:0 6px}${RF_H} .alu .alu-fv-row .mhg-plate.fv-more{min-width:46px;font-size:11px;padding:0 4px}${RF_H} .alu .alu-fv-row .alu-n{letter-spacing:-.03em}
${rfLand('R [data-assistant-chat]>div>div:first-child{padding:4px 12px}R [data-assistant-chat]>div>div:first-child [data-assistant-chat-face]{width:44px;height:44px}R [data-assistant-chat]>div>.mh-scroll{min-height:60px!important}R .rfl-sign{padding-block:4px}R .alu .rfl-sill .mhg-plate{padding-inline:0;letter-spacing:-.03em}R .rfl-sign>small,R .rfl-stage>.tag small{display:none}R .rfl-sign em .rfl-med{width:30px!important;height:30px!important}')}
.rfl-sign em{display:flex;margin-right:2px}.rfl-sign em>*+*{margin-left:-8px}.rfl-sign:has(em){justify-content:flex-start;align-items:center}
.rfl-wall{position:absolute;inset:0;background:linear-gradient(#0000 62%,#a56c43 62%),linear-gradient(#ffe1e8,#f3b9c8)}
${''/* 端から端まで使う画面(町・友情・フレンド・マスモン) */}
${RF_H} [data-rfl-full]:not([data-alu-wide]) .alu-main{padding:0 0 12px;gap:0}
${RF_H} [data-rfl-full]:not([data-alu-wide]) .alu-main>:not(.alu-scene,.rfl-base,.rfl-lintel,style){margin:12px 12px 0;flex:none}${RF_H} [data-rfl-full]:not([data-alu-wide]) .alu-main>.mhg-plate.wide{width:calc(100% - 24px)}
${RF_H} [data-rfl-full]:not([data-alu-wide]) .alu-scene{border:0;border-radius:0;background:none}${RF_H} [data-rfl-full]:not([data-alu-wide]) .alu-scene>*{border-radius:0!important}
.rfl-base .alu-n{margin:0!important;color:#ffeadb!important;text-shadow:0 1px 2px #000}
.rfl-people{display:grid;gap:8px}.rfl-people>b{justify-self:start;padding:2px 10px;border-radius:8px;background:#20131b;color:#ffd977;font-size:13px;box-shadow:inset 0 1px 3px #000}.rfl-people>div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 4px}
.alu .rfl-people button{display:grid;justify-items:center;width:78px;padding:3px 0;border:0;background:none;color:#fff6ec;line-height:1.35}.alu .rfl-people button>b{margin-top:5px;font-size:13px;font-weight:900;text-shadow:0 1px 2px #000}.alu .rfl-people button>small{font-size:10px;color:#ffe3ec;white-space:nowrap;text-shadow:0 1px 2px #000}.rfl-people .rfl-med{box-shadow:0 0 0 2.5px #e0ad45,0 0 0 4px #0a0d0c,0 5px 0 3px #3b2a12}.alu .rfl-people button:active .rfl-med{transform:translateY(3px);box-shadow:0 0 0 2.5px #e0ad45,0 0 0 4px #0a0d0c}
.rfl-places{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 10px}
.alu .rfl-places>button{position:relative;height:104px;padding:0;overflow:hidden;border:3px solid transparent;border-radius:14px;background:linear-gradient(#3a222c,#3a222c) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12}.alu .rfl-places>button:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
.rfl-places img{display:block;width:100%;height:100%;object-fit:cover}.rfl-places .fc{position:absolute;left:7px;top:7px;display:flex}.rfl-places .fc>*+*{margin-left:-9px}.rfl-places .fc img{object-fit:cover}
.rfl-places .nm{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:4px;min-height:30px;padding:2px 9px;background:#21141cf0;color:#fff;font-size:13px;line-height:1.25;text-align:left}.rfl-places .nm{flex-wrap:wrap}.rfl-places .nm>.alu-chip{padding:0 6px;font-size:10px;white-space:nowrap}
${''/* 友情: 円盤石の卓 */}
${RF_H} [data-rfl-graph]{background:radial-gradient(closest-side,#0000 99%,#0000),linear-gradient(#0000 0,#0000 100%),${RFL_FLOOR} 0 0/100% 100%,#bb8052!important}
[data-rfl-graph]>div::before{content:"";position:absolute;left:50%;top:50%;height:74%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:${RF_DISC} 50% 50%/102% no-repeat,#8a6a72;box-shadow:0 0 0 4px #e0ad45,0 0 0 6px #3a222c,0 10px 14px #0007}
[data-rfl-graph] svg line:nth-child(2){stroke-width:6px;opacity:1}
.rfl-line{display:block;white-space:normal;line-height:1.35}.rfl-line>span{display:inline-block;max-width:100%;overflow-wrap:anywhere}
.rfl-poke{position:absolute;z-index:8;width:max-content;margin:0;padding:8px 13px;border:2px solid var(--ac);border-radius:14px;background:#fffaf5;color:#2a1720;font-size:13px;font-weight:900;line-height:1.4;word-break:auto-phrase;text-wrap:balance;pointer-events:none;translate:-50% 0;animation:rflPoke .22s ease-out both}
.rfl-poke::after{content:"";position:absolute;left:calc(50% + var(--tx) - 7px);bottom:-8px;width:12px;height:12px;border:solid var(--ac);border-width:0 2px 2px 0;background:#fffaf5;transform:rotate(45deg)}.rfl-poke.low::after{bottom:auto;top:-8px;border-width:2px 0 0 2px}
[data-assistant-life-roomview]:has(.rfl-poke) .rfl-zz{visibility:hidden}
@keyframes rflPoke{0%{opacity:0;transform:translateY(5px) scale(.9)}100%{opacity:1;transform:none}}
@keyframes rflHop0{0%,100%{transform:none}35%{transform:translateY(-9px)}70%{transform:translateY(1px)}}@keyframes rflHop1{0%,100%{transform:none}35%{transform:translateY(-9px)}70%{transform:translateY(1px)}}
.rfl-hop0{animation:rflHop0 .34s ease-out}.rfl-hop1{animation:rflHop1 .34s ease-out}@media(prefers-reduced-motion:reduce){.rfl-poke,.rfl-hop0,.rfl-hop1{animation:none}}
.rfl-scene{position:absolute;inset:0;overflow:hidden;background:#1d1119}.rfl-scene>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 60%}.rfl-scene>.tint{position:absolute;inset:0}.rfl-scene>.tint.t-morning{background:linear-gradient(#ffd3a83d,#0000 60%)}.rfl-scene>.tint.t-evening{background:linear-gradient(#ff78503d,#6e325a47)}.rfl-scene>.tint.t-night{background:linear-gradient(#0a0f3299,#0a0f3280)}
.rfl-scene>.who{position:absolute}.rfl-scene>.who>img{display:block;max-width:none;filter:drop-shadow(0 0 1px #2a1414cc)}.rfl-scene>.sh{position:absolute;height:26px;border-radius:50%;background:radial-gradient(#0008,#0000 70%)}
.rfl-scene>.counter{position:absolute;z-index:3;left:0;right:0;bottom:0;border-top:3px solid #e0ad45;box-shadow:0 -1.5px 0 #0a0d0c,0 -10px 14px #0005;background:${RFL_WOOD}}
${RF_H}[data-rfl-scene] .fixed:has(>div>[data-assistant-peer-talk]){bottom:calc(9px + env(safe-area-inset-bottom))!important}
${RF_H}[data-rfl-scene] [data-assistant-peer-talk]{border:3px solid #0000!important;border-radius:14px;padding:9px 11px;background:linear-gradient(#2c1b25,#1d1119) padding-box,${RF_GOLD}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 8px #0008}
${RF_H}[data-rfl-scene] [data-assistant-peer-line]{font-size:13px;font-weight:800}${RF_H}[data-rfl-scene] [data-assistant-peer-talk] p.leading-none{font-size:11px}${RF_H}[data-rfl-scene] [data-assistant-peer-talk] .text-slate-500{font-size:11px;color:#cdb8c1}
${RF_H}[data-rfl-scene] [data-assistant-peer-close]{min-height:44px;margin-top:-6px;padding-inline:14px;border:2px solid #0000;border-radius:9px;color:#fff6ec;background:${rfStone('#7a4a5e', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 2px 0 1.5px #3b2a12}
${RF_H} .mhl-scene:has(.rfl-scene) .mhl-hdr{padding-bottom:0;background:linear-gradient(#1d1119e6,#1d111999 60%,#1d111900);padding-bottom:12px}${RF_H} .mhl-scene:has(.rfl-scene) .mhl-hdr :is([data-assistant-life-scene-icon]){display:none}${RF_H} .mhl-scene:has(.rfl-scene) .mhl-ti{font-size:20px;line-height:44px;background:none;color:#fff;text-shadow:0 2px 0 #0a0d0c}
${RF_H} .mhl-scene:has(.rfl-scene) :is([data-assistant-life-scene-back],[data-assistant-life-daily-scene-back]){border:2px solid #0000;border-radius:10px;padding-inline:14px;font-size:13px;color:#fff6ec;background:${rfStone('#7a4a5e', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} .mhl-scene:has(.rfl-scene) [data-assistant-life-scene-result],${RF_H} .mhl-scene:has(.rfl-scene) [data-assistant-life-daily-talk]{border:3px solid #0000;background:linear-gradient(#2c1b25,#1d1119) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} .mhl-scene:has(.rfl-scene) :is([data-assistant-life-daily-choice],[data-assistant-life-daily-scene-close]){border:3px solid #0000;border-radius:11px;font-size:13px;color:#360a1f;background:${rfStone('#ee86b1', 20, 70)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b430f}
${RF_H} .mhl-scene:has(.rfl-scene) :is([data-assistant-life-scene-done],[data-assistant-life-daily-talk]){z-index:5}
.amgc-root:has(>.rfl-train){padding:0!important;background:#1d1119!important;overflow:hidden!important}.amgc-root>.rfl-train{flex:1;min-height:0}
.rfl-train{display:grid;grid-template:auto auto minmax(0,1fr) auto/minmax(0,1fr);color:#fff;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)}
.rfl-train>.top{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;min-height:52px;padding:calc(4px + env(safe-area-inset-top)) 10px 4px;border-bottom:3px solid #e0ad45;background:${rfStone('#8d5269', 60, 30)}}.rfl-train>.top>b{text-align:center;font-size:16px;font-weight:900;text-shadow:0 1px 0 #0a0d0c}.rfl-train>.top>small{min-width:62px;text-align:right;font-size:11px;font-weight:800}
.rfl-train>.top button{min-height:44px;padding:0 14px;border:2px solid #0000;border-radius:10px;font-size:13px;font-weight:900;color:#fff6ec;background:${rfStone('#7a4a5e', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
.rfl-train>.aim{display:flex;align-items:center;gap:9px;padding:7px 12px;background:${RFL_WOOD}}.rfl-train>.aim small{flex:none;padding:2px 8px;border-radius:7px;font-size:11px;font-weight:900;color:#3a1a06;background:linear-gradient(#ffe39a,#d99a36)}.rfl-train>.aim p{margin:0;font-size:13px;font-weight:800;line-height:1.4;word-break:auto-phrase}
.rfl-train>.stg{position:relative;min-height:0;overflow:hidden;border-top:3px solid #e0ad45}.rfl-train>.base{display:grid;gap:9px;max-height:46vh;overflow-y:auto;padding:11px 12px calc(12px + env(safe-area-inset-bottom));border-top:3px solid #e0ad45;background:${RFL_WOOD}}
.rfl-train>.base .ctl{display:grid;grid-template-columns:50px 50px minmax(0,1fr) minmax(0,1fr);gap:8px}.rfl-train>.base .ctl button{min-height:46px;padding:0 4px;border:2px solid #0000;border-radius:11px;font-size:13px;font-weight:900;white-space:nowrap;color:#fff6ec;background:${rfStone('#7a4a5e', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}.rfl-train>.base .ctl button:active{transform:translateY(2px)}.rfl-train>.base .ctl button.on{color:#360a1f;background:${rfStone('#ee86b1', 20, 70)}}
.rfl-train>.base .note{margin:0;padding:7px 10px;border-radius:9px;background:#21141ccc;font-size:11px;font-weight:700;line-height:1.5;color:#f0dde4;word-break:auto-phrase}
.rfl-train .ambw-card{margin:0;padding:9px 12px;border:3px solid #0000;border-radius:12px;background:linear-gradient(#2c1b25,#1d1119) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c}
.rfl-spar{position:absolute;inset:0;isolation:isolate}.rfl-spar>.bg{position:absolute;inset:0;z-index:-1;width:100%;height:100%;object-fit:cover;object-position:50% 78%}
.rfl-spar>.dk{position:absolute;bottom:34px;width:calc(var(--s)*.98);height:calc(var(--s)*.27);translate:-50% 0;border-radius:50%;background:radial-gradient(closest-side,#0000 84%,#6d555c 85%),${RF_DISC} 50% 50%/102% 102% no-repeat,#8a6a72;box-shadow:0 0 0 3px #e0ad45,0 0 0 4.5px #3a222c,0 8px 0 2px #5b4650,0 12px 12px 3px #0007}
.rfl-spar>.a{left:26%}.rfl-spar>.b{left:74%}.rfl-spar>.mon{position:absolute;bottom:calc(34px + var(--s)*.1);width:var(--s);height:var(--s);margin-left:calc(var(--s)/-2)}.rfl-spar>.mon.a>*{transform:scaleX(-1)}.rfl-spar>.mon.b>*{filter:brightness(.16) drop-shadow(0 0 5px #c9a4ff)}
.rfl-spar>.nm{position:absolute;bottom:7px;translate:-50% 0;padding:3px 12px;border:2px solid #0000;border-radius:9px;font-size:13px;white-space:nowrap;background:linear-gradient(#2a1a23,#1d1119) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c}
.rfl-spar>.tech{position:absolute;left:0;top:14px;padding:5px 34px 6px 16px;color:#fff;background:linear-gradient(90deg,#7c2f50f2 70%,#7c2f5000);border-block:2px solid #e0ad45;animation:rflTech .22s ease-out both}.rfl-spar>.tech small{display:block;font-size:11px;font-weight:800;color:#ffd9e8}.rfl-spar>.tech b{font-size:20px;font-weight:900;text-shadow:0 2px 0 #0a0d0c}
.rfl-spar.low>.tech{top:6px;display:flex;align-items:baseline;gap:8px;padding:3px 30px 4px 12px}.rfl-spar.low>.tech b{font-size:16px}
.rfl-train .rfl-match{container-type:inline-size;position:absolute;inset:0;display:block;height:auto}.rfl-train .rfl-match>.msa-stage{height:100%!important;width:100%;min-height:0!important;max-height:none;border-radius:0}@media(max-height:640px){.rfl-match>.vs{display:none!important}}.rfl-train .rfl-match .msa-f img.msa-img{scale:calc(var(--rfs,1)*var(--rfk,1));transform-origin:50% 100%;transition:scale .5s,left .5s}.rfl-train .rfl-match .msa-f{--rfc:calc(var(--msa-cx,50)*1cqw);--rfw:calc(var(--msa-iw,0px)*var(--rfs,1)*var(--rfk,1)/2 + 3px - var(--rfc,50cqw));}.rfl-train .rfl-match .msa-f[data-msa-fighter=B]{--rfc:calc((100 - var(--msa-cx,50))*1cqw)}.rfl-train .rfl-match .msa-f .msa-shadow{transition:translate .5s;translate:max(0px,var(--rfw))}.rfl-train .rfl-match .msa-f[data-msa-fighter=B] .msa-shadow{translate:min(0px,-1*var(--rfw))}.rfl-train .rfl-match .msa-stage .msa-f[data-msa-fighter=A] img.msa-img{left:max(var(--msa-ix,0px),var(--rfw))}.rfl-train .rfl-match .msa-stage .msa-f[data-msa-fighter=B] img.msa-img{left:min(var(--msa-ix,0px),-1*var(--rfw))}@media(max-height:500px){.rfl-train .rfl-match{--rfk:.84}}
.rfl-match>.vs{position:absolute;z-index:8;left:8px;right:8px;bottom:36px;display:flex;justify-content:space-between;align-items:center;gap:6px;margin:0;pointer-events:none}.rfl-match>.vs span{padding:3px 10px;border:2px solid #0000;border-radius:9px;font-size:11px;font-weight:900;color:#fff;background:linear-gradient(#2a1a23,#1d1119) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c}.rfl-match>.vs i{font-style:normal;font-size:11px;font-weight:900;color:#ffd977;text-shadow:0 1px 2px #000}
.rfl-match>.say{position:absolute;z-index:8;left:0;right:0;bottom:0;min-height:30px;display:flex;align-items:center;justify-content:center;padding:3px 10px;font-size:13px;font-weight:800;text-align:center;color:#fff;background:#1d1119e0;overflow:hidden}.rfl-match>.say *{margin:0;background:none!important;color:inherit;white-space:nowrap}
.rfl-train>.base .foes{display:block;height:auto}.rfl-train>.base .ctl.five{grid-template-columns:44px 44px minmax(0,1.15fr) minmax(0,1.15fr) minmax(0,.9fr);gap:6px}.rfl-train>.base .ctl.five button{font-size:12px}.rfl-train>.base .ctl .msa-bgsw{display:grid;align-content:center;justify-items:center;line-height:1.15}.rfl-train>.base .ctl .msa-bgsw small{font-size:10px}
@keyframes rflTech{from{opacity:0;transform:translateX(-30px)}}@keyframes rflGoA0{0%,100%{transform:none}35%{transform:translateX(26%) rotate(3deg)}}@keyframes rflGoA1{0%,100%{transform:none}35%{transform:translateX(26%) rotate(3deg)}}@keyframes rflGoB0{0%,30%,100%{transform:none}48%{transform:translateX(12%) rotate(5deg)}}@keyframes rflGoB1{0%,30%,100%{transform:none}48%{transform:translateX(12%) rotate(5deg)}}
.rfl-spar>.mon.a.go0{animation:rflGoA0 .5s ease-out}.rfl-spar>.mon.a.go1{animation:rflGoA1 .5s ease-out}.rfl-spar>.mon.b.go0{animation:rflGoB0 .5s ease-out}.rfl-spar>.mon.b.go1{animation:rflGoB1 .5s ease-out}@media(prefers-reduced-motion:reduce){.rfl-spar>:is(.mon,.tech){animation:none!important}}
${rfLand('R .rfl-train{grid-template:auto auto minmax(0,1fr)/minmax(0,1.25fr) minmax(0,1fr)}R .rfl-train>.top{grid-column:1/3}R .rfl-train>.aim{grid-column:2;grid-row:2}R .rfl-train>.stg{grid-column:1;grid-row:2/4;border-top:0;border-right:3px solid #e0ad45}R .rfl-train>.base{grid-column:2;grid-row:3;max-height:none;align-content:start;border-top:0}R .rfl-train[data-rfl-train="match"]{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)}')}
.rfl-sign{z-index:2;pointer-events:none}
.rfl-pairs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.rfl-pair{display:grid;justify-items:center;align-content:start;gap:3px;padding:7px 8px;border:3px solid transparent;border-radius:14px;color:#fff;background:linear-gradient(#2a1a23,#21141c) padding-box,var(--rf-st) 0 0/240px border-box,linear-gradient(#a37686,#6b4756) border-box;box-shadow:0 0 0 1.5px #0a0d0c}
.rfl-pair .fc{display:flex}.rfl-pair .fc>*+*{margin-left:-8px}.rfl-pair .nm{display:flex;flex-wrap:wrap;justify-content:center;font-size:13px;line-height:1.3}.rfl-pair>i{width:100%;height:9px;border-radius:5px;background:#0d070a;box-shadow:inset 0 1px 2px #000,0 0 0 1px #7d5867;overflow:hidden}.rfl-pair>i::before{content:"";display:block;width:calc(var(--v)*100%);height:100%;background:linear-gradient(#ffa9cb 45%,#e0568f 45%)}.rfl-pair small{display:flex;flex-wrap:wrap;justify-content:center;font-size:11px;line-height:1.35;color:#f0dde4}.rfl-pair .mhg-plate{margin-top:auto;min-height:44px}
${rfLand('R .rfl-pairs{grid-template-columns:minmax(0,1fr);gap:8px}R .rfl-pair{grid-template-columns:auto minmax(0,1fr) 84px;align-items:center;justify-items:start;column-gap:8px;row-gap:3px;padding:5px 8px}R .rfl-pair .fc{grid-row:1/4}R .rfl-pair .fc .rfl-med{width:44px!important;height:44px!important}R .rfl-pair .fc>*+*{margin-left:-14px}R .rfl-pair>:is(.nm,i,small){grid-column:2}R .rfl-pair :is(.nm,small){justify-content:flex-start}R .rfl-pair .mhg-plate{grid-column:3;grid-row:1/4;margin:0;width:100%}')}
@media(orientation:portrait) and (max-height:640px){${RF_H} .rfl-pairs{grid-template-columns:minmax(0,1fr);gap:8px}${RF_H} .rfl-pair{grid-template-columns:auto minmax(0,1fr) 84px;align-items:center;justify-items:start;column-gap:8px;row-gap:3px;padding:5px 8px}${RF_H} .rfl-pair .fc{grid-row:1/4}${RF_H} .rfl-pair .fc .rfl-med{width:44px!important;height:44px!important}${RF_H} .rfl-pair .fc>*+*{margin-left:-14px}${RF_H} .rfl-pair>:is(.nm,i,small){grid-column:2}${RF_H} .rfl-pair :is(.nm,small){justify-content:flex-start}${RF_H} .rfl-pair .mhg-plate{grid-column:3;grid-row:1/4;margin:0;width:100%}}
${''/* マスモン */}
.rfl-stage{position:relative;isolation:isolate;height:100%;overflow:hidden;background:#7fb760}.rfl-stage>.bg{z-index:-1;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 78%}
.alu .rfl-stage>.mon{position:absolute;left:50%;bottom:96px;transform:translateX(-50%);padding:0;border:0;background:none;display:flex;justify-content:center}
.rfl-stage::before{content:"";position:absolute;z-index:0;left:50%;bottom:72px;width:78%;max-width:320px;height:84px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,#0000 86%,#6d555c 87%),${RF_DISC} 50% 50%/102% 102% no-repeat,#8a6a72;box-shadow:0 0 0 3px #e0ad45,0 0 0 4.5px #3a222c,0 12px 0 2px #5b4650,0 16px 14px 4px #0007}
.rfl-stage>.own{position:absolute;right:14px;top:12px;box-shadow:0 0 0 2.5px #e0ad45,0 0 0 4px #0a0d0c,0 4px 6px #0008}
.rfl-stage>.tag{position:absolute;left:12px;right:12px;bottom:8px;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:0 9px;padding:5px 10px;border:3px solid transparent;border-radius:12px;color:#fff;background:linear-gradient(#2a1a23,#1d1119) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c;line-height:1.35}
.rfl-stage>.tag :is(small,span,em){font-size:11px;font-style:normal;color:#f0dde4}.rfl-stage>.tag small{color:#ffb3d1}.rfl-stage>.tag b{font-size:20px;font-weight:900}.rfl-stage>.tag em{color:#ffd977}
.rfl-stage.low>.mon{bottom:58px}.rfl-stage.low::before{bottom:46px;height:52px;width:56%}.rfl-stage.low>.tag b{font-size:16px}
/* 低い縦(320×568)は名札が2行で高い。横のままの高さだと足元と台を隠すので、2行ぶん上げる */
@media(orientation:portrait){.rfl-stage.low>.mon{bottom:74px}.rfl-stage.low::before{bottom:60px}}
${RF_H} .alu .alu-mm-who button{background:#21141c;border-color:#a37686;box-shadow:0 0 0 1.5px #21141c}${RF_H} .alu .alu-mm-who button[aria-pressed="true"]{border:3px solid #ffe28a;box-shadow:0 0 0 1.5px #21141c,0 0 9px 3px #ffb52e99}
.rfl-lintel.who{padding:6px 10px 5px;min-height:0}.rfl-lintel.who .alu-mm-who{flex:1;min-width:0;margin:0;padding:3px 3px 4px}
.rfl-base .alu-mm-bars{margin:0;padding:8px 10px;border-radius:9px;background:#20131b;box-shadow:inset 0 1px 3px #000}${RF_H} .alu-mm-bars>div{color:#fff}${RF_H} .alu-mm-bars i{height:9px;border-radius:5px;background:#0d070a;box-shadow:inset 0 1px 2px #000,0 0 0 1px #7d5867}${RF_H} .alu-mm-bars b{background:linear-gradient(#ffd98a 45%,#e59a2e 45%)}
${RF_H} .alu .alu-go{border:3px solid transparent;border-radius:12px;color:#360a1f;background:${rfStone('#ee86b1', 20, 70)};box-shadow:inset 0 0 0 1.5px #6b430f6b,0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f}
${RF_H} .alu-gains>div{border:2px solid transparent;background:linear-gradient(#20131b,#20131b) padding-box,${RF_GOLD}}
${''/* 贈り物・家具・買って贈る・おしゃべり・着替え */}
${RF_H} :is([data-assistant-life-give-sheet]>div,[data-assistant-life-buy-confirm]>div,[data-assistant-life-furn-sheet]>.mhl-sheet,[data-assistant-chat]>div){border:3px solid transparent!important;background:linear-gradient(#2c1b25,#1d1119) padding-box,${RF_GOLD}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 -8px 24px #0009}
${RF_H} [data-assistant-life-furn-sheet] .mhl-en{display:none}${RF_H} [data-assistant-life-furn-layout]{word-break:auto-phrase;text-wrap:balance;line-height:1.3}
${RF_H} [data-assistant-life-give-actions]{background:#1d1119!important}
${RF_H} :is([data-assistant-life-give-go],[data-assistant-life-give-buy],[data-assistant-life-buy-go],[data-assistant-life-furn-layout],[data-assistant-life-furn-give],[data-assistant-life-furn-buy],[data-assistant-chat-send],[data-assistant-callname-yes]){border:3px solid transparent!important;border-radius:12px!important;color:#360a1f!important;background:${rfStone('#ee86b1', 20, 70)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b430f!important}
${RF_H} :is([data-assistant-life-give-cancel],[data-assistant-life-buy-cancel],[data-assistant-chat-close],[data-assistant-callname-no],[data-assistant-callname-choice],[data-assistant-life-give-help]){border:2px solid transparent!important;border-radius:10px!important;color:#fff6ec!important;background:${rfStone('#7a4a5e', 150, 40)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} :is([data-assistant-life-give-sheet],[data-assistant-life-buy-confirm],[data-assistant-chat],[data-assistant-life-furn-sheet]) button:disabled{color:#a99aa0!important;background:#352a2f!important;box-shadow:inset 0 0 0 1.5px #55464c!important;opacity:1!important}
${RF_H} [data-assistant-life-give-kind]{min-height:92px;padding:4px 2px;border:3px solid transparent;border-radius:12px;background:linear-gradient(#20131b,#2d1c26) padding-box,var(--rf-st) 0 0/240px border-box,#6b4756 border-box}
${RF_H} [data-assistant-life-give-kind][aria-selected="true"]{background:linear-gradient(#5b2f45,#3a1f2e) padding-box,${RF_GOLD};box-shadow:0 0 9px 2px #ffb52e88}
${RF_H} [data-assistant-life-give-kind]>span:first-child{width:48px;height:48px;margin:0 auto}${RF_H} [data-assistant-life-give-kind-name]{letter-spacing:-.04em;margin-inline:-2px}
@media(max-height:640px){${RF_H} [data-assistant-life-give-kind]{min-height:62px!important;padding:1px 1px 2px}${RF_H} [data-assistant-life-give-kind]>span:first-child{width:27px;height:27px}${RF_H} [data-assistant-life-give-kind-name]{margin-top:0;line-height:1.08}${RF_H} [data-assistant-life-give-sheet]>div{padding-top:7px}}
${''/* 横は窓を広げて8列に。14〜15個が2段に収まり、値段も選んだ物の説明も最初から見える */}
${rfLand('R [data-assistant-life-give-sheet]>div{max-width:680px}R [data-assistant-life-give-sheet] [role="tablist"]{grid-template-columns:repeat(8,minmax(0,1fr))}')}
${RF_H} :is([data-assistant-life-give-pair],[data-assistant-life-give-solo]){border:2px solid transparent;border-radius:10px;background:linear-gradient(#33202a,#33202a) padding-box,#6b4756 border-box}${RF_H} :is([data-assistant-life-give-pair],[data-assistant-life-give-solo])[aria-pressed="true"]{color:#fff;background:${rfStone('#d0678f', 90, 30)}}
${RF_H} :is([data-assistant-life-give-person],[data-assistant-life-give-peer],[data-assistant-life-furn-row]){background:#20131b;box-shadow:inset 0 0 0 1px #6b4756}
${RF_H} [data-assistant-chat]>div>.mh-scroll>p{color:#ffe9dc;font-size:13px}${RF_H} [data-assistant-life-furn-row]>span:first-child{width:44px;height:44px;flex:none}
${RF_H} [data-assistant-chat]>div>div:first-child{gap:12px;padding:10px 12px;border-bottom:3px solid #e0ad45;border-radius:12px 12px 0 0;background:${RFL_WOOD}}${RF_H} [data-assistant-chat]>div>div:first-child p{color:#fff!important;text-shadow:0 1px 2px #000}${RF_H} [data-assistant-chat]>div>div:first-child p:first-child{font-size:16px}
${RF_H} [data-assistant-chat-face]{width:80px;height:80px;border-width:3px;box-shadow:0 0 0 2.5px #e0ad45,0 0 0 4px #0a0d0c;margin:3px}@media(max-height:600px){${RF_H} [data-assistant-chat-face]{width:56px;height:56px}${RF_H} [data-assistant-chat]>div>.mh-scroll{min-height:70px!important}}
${RF_H} [data-assistant-chat-msg="user"]>p{background:#7a4a5e;color:#fff}${RF_H} [data-assistant-chat-msg]:not([data-assistant-chat-msg="user"])>p{background:#fff4ea;color:#3a222c;border-width:2px}${RF_H} [data-assistant-chat-msg]:not([data-assistant-chat-msg="user"]) :is([data-assistant-chat-notes],[data-assistant-chat-monsters])>span{background:#3a222c}
${RF_H} [data-assistant-chat-input]{border:2px solid #a37686;background:#120a0f}
${RF_H} [data-picker-sheet="assistant-costume"]>div{border:3px solid transparent;border-bottom:0;background:linear-gradient(#2c1b25,#1d1119) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-preview]{position:relative;justify-content:flex-start;gap:16px;margin-top:8px;padding:10px 16px;border:3px solid transparent;background:var(--pp,none) padding-box,linear-gradient(#ffe1e8,#f3b9c8) padding-box,${RF_GOLD}}${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-preview]>img{width:112px;height:112px;background:#fff6;box-shadow:0 0 0 3px #e0ad45,0 0 0 5px #0a0d0c,0 5px 6px #0005}${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-preview]>span{padding:6px 12px;border-radius:9px;background:#21141c;box-shadow:0 0 0 1px #0a0d0c}${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-preview] b{font-size:16px;white-space:normal}${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-preview] small{font-size:11px;color:#f0dde4}
${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-chip]{min-height:44px;border:2px solid transparent;border-radius:10px;color:#f0dde4;background:linear-gradient(#33202a,#33202a) padding-box,#6b4756 border-box;font-size:13px}${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-chip][aria-selected="true"]{border:3px solid transparent;color:#fff1f6;background:${rfStone('#d0678f', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c}${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-chip]>span{color:inherit}
${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-body]{padding-top:6px}${RF_H} [data-picker-sheet="assistant-costume"]>div>div:last-child>button{border:2px solid transparent;border-radius:10px;color:#fff6ec;font-size:13px;background:${rfStone('#7a4a5e', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}${RF_H} [data-picker-sheet="assistant-costume"] [data-assistant-costume-locked-info]{border:2px solid transparent;background:linear-gradient(#20131b,#20131b) padding-box,${RF_GOLD}}
${rfLand('R [data-picker-sheet="assistant-costume"]>div{max-width:640px}R [data-picker-sheet="assistant-costume"] .grid{grid-template-columns:repeat(5,minmax(0,1fr))}R [data-picker-sheet="assistant-costume"] [data-picker-preview]{margin-top:4px;padding:4px 12px}R [data-picker-sheet="assistant-costume"] [data-picker-preview]>img{width:56px;height:56px}R [data-picker-sheet="assistant-costume"] h3+p{display:none}R [data-picker-sheet="assistant-costume"]>div>div:first-child{padding-top:6px;padding-bottom:4px}')}
${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-preview] b{word-break:keep-all;overflow-wrap:anywhere;line-height:1.3}@media(max-width:359px){${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-preview]{gap:10px;padding:10px}${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-preview]>img{width:92px;height:92px}${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-preview]>span{padding:6px 9px}${RF_H} [data-picker-sheet="assistant-costume"] [data-picker-preview] b{font-size:13px}}
${RF_H} [data-assistant-costume-option]{border:3px solid transparent;border-radius:14px;background:linear-gradient(#2a1a23,#21141c) padding-box,var(--rf-st) 0 0/240px border-box,#6b4756 border-box;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #2c1a22}${RF_H} [data-assistant-costume-option][aria-pressed="true"]{background:linear-gradient(#5b2f45,#3a1f2e) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 0 10px 3px #ffb52e88}
${RF_H} [data-assistant-costume-option] img{width:74px;height:74px;background:${RF_DISC} 50% 50%/102% no-repeat;box-shadow:0 0 0 2.5px #e0ad45,0 0 0 4px #0a0d0c}${RF_H} [data-assistant-costume-option] .text-\\[9px\\]{font-size:11px}${RF_H} [data-assistant-costume-option] .text-\\[8px\\]{font-size:10px}
@media(max-width:359px){[data-rfl-house] .mhl-door{left:57%!important}.rfl-sign:has(em)>small{display:none}.rfl-sign em .rfl-med{width:30px!important;height:30px!important}.rfl-lintel.reward{padding:5px 8px}.rfl-lintel.reward figure{display:none!important}.rfl-pair .fc .rfl-med{width:46px!important;height:46px!important}[data-rfl-house][data-rfl-house].mhl-house .mhl-room :is(.tag.tag,.bb.bb) b,[data-rfl-house][data-rfl-house].mhl-house .mhl-room :is(.tag.tag,.bb.bb) b span{font-size:10px!important;letter-spacing:-.05em}${RF_H} .alu .alu-tabs button{letter-spacing:-.07em}.rfl-lintel.reward figcaption{display:none}.rfl-lintel.reward figure img{width:34px;height:34px}.rfl-base .rfl-disc>.st{width:50px;height:50px}.rfl-sill{grid-template-columns:66px minmax(0,1fr) 66px;gap:5px;padding-inline:5px}.rfl-disc>.st{width:60px;height:60px;margin-top:-20px}.rfl-lintel{gap:7px;padding-inline:8px}}
`;
