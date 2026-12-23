// ビートクエストの結果の場面で、バトル部の技の演出(枝 claude/battle-fx-boost-proto の fx2.js)を鳴らす・描くための、見本を撮る時だけの橋渡し。
//   ゲーム本体には入れない。バトル部の部品が本体に入ったら、この橋渡しは捨てて 39-beat-quest-battle.jsx の beatQuestFxKit だけを差し替える。
//   読む順: fx.js → gl.js → fx2.js(下の patch を当てた物)→ この部品
//   patch: 画面の広さを場面に合わせる・大きさ(grow)を成績で変える。技の描き方そのものは変えない
'use strict';
const patch = (src) => {
  const r = (a, b) => { if (src.split(a).length !== 2) throw new Error(`fx2.js の形が変わった: ${a.slice(0, 60)}`); src = src.replace(a, () => b); };
  r('W = 390, H = 844, LEAD = 300;', 'W = window.__bqStage.w, H = window.__bqStage.h, LEAD = 0;');
  r('FH = 664,', 'FH = H,');
  // 変身する子(フロリエル): 変身の作りは立つ場所と大きさが決まっているので、場面の立ち位置(sc.flo = 体の中心と高さ)へ、まるごと写す
  r('lerp(62, S0, v)', 'lerp(sc.flo ? 150 : 62, S0, v)'); r('+ 16 * L, 62, z)', '+ 16 * L, sc.flo ? 132 : 62, z)'); r('lerp(lerp(s1, D.s, v), 62, z)', 'lerp(lerp(s1, D.s, v), sc.flo ? 132 : 62, z)');
  r('R = vary(sc.fx2, sc, A, E),', `R = sc.flo ? (() => { const C = sc.unique ? { x: 122, y: 452, s: 204 } : { x: 104, y: 448, s: 182 }, Hc = sc.flo, k = Hc.s / C.s, E1 = { x: C.x + (E.x - Hc.x) / k, y: C.y + (E.y - Hc.y) / k }, B = vary(sc.fx2, sc, { x: 82, y: 478 }, E1),
      wr = (f) => (o, ...a) => { c.save(); c.translate(Hc.x, Hc.y); c.scale(k, k); c.translate(-C.x, -C.y); const v = f(o, ...a); c.restore(); return v; };
      return { ...B, enemyA: (w) => (B.enemyA ? B.enemyA(w) : 1) * (sc.foeA ? sc.foeA(w - B.I) : 1), back: B.back && wr(B.back), ally: wr(B.ally), front: wr(B.front) }; })() : ((g) => { const A1 = { x: E.x + (A.x - E.x) / g, y: E.y + (A.y - E.y) / g }, B = vary(sc.fx2, sc, A1, E),
      wr = (f) => (o, ...a) => { c.save(); c.translate(E.x, E.y); c.scale(g, g); c.translate(-E.x, -E.y); const v = f(o, ...a); c.restore(); return v; };
      return { ...B, enemyA: (w) => (B.enemyA ? B.enemyA(w) : 1) * (sc.foeA ? sc.foeA(w - B.I) : 1), back: B.back && wr(B.back), ally: wr(B.ally), front: wr(B.front) }; })(sc.grow || 1),`);
  r('if (!sc.unique) return null; const k = cv(780, 140)', 'if (!sc.unique || !sc.skill) return null; const k = cv(780, 140)'); // 技名の帯は場面の側で出す
  return src;
};
const kit = () => {
  const NAME = { fire: 'fire2', bolt: 'thunder2', ice: 'ice2', water: 'water2', plant: 'leaf2', leaf: 'leaf2', holy: 'light2', light: 'light2', dark: 'dark2', magic: 'magic2', slash: 'slash2', strike: 'strike2' };
  const CONTACT = ['slash2', 'strike2'];
  const blank = document.createElement('canvas'); blank.width = blank.height = 2; blank.naturalWidth = blank.naturalHeight = 2;
  const cap = document.createElement('div'); // 使わない部品の受け皿(数字・ライフ・札は場面の側で出す)
  cap.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0'; cap.innerHTML = '<span>0</span>';
  // 部品が敵として描く絵。大きい元絵のままだと照り返しを作るのが重いので 512 に縮めた写しを渡す
  const proxy = (img, box) => {
    const z = Math.min(1, 512 / Math.max(img.naturalWidth, img.naturalHeight)), k = document.createElement('canvas');
    k.width = Math.round(img.naturalWidth * z); k.height = Math.round(img.naturalHeight * z); k.naturalWidth = k.width; k.naturalHeight = k.height;
    const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, k.width, k.height);
    k.getBoundingClientRect = () => box; return k;
  };
  const flo = {}; // フロリエルの2つの姿(染めていない絵。染めた子の見本は、部品が本体に入ってから)
  const prepare = async () => { const m = typeof ALL_PLAYER_MONSTERS === 'object' ? ALL_PLAYER_MONSTERS.Floriel : null; if (!m) return; for (const [k, src] of [['F-before', m.imgUrl], ['F-after', m.formAfterImgUrl]]) { const im = new Image(); im.src = src; await im.decode().catch(() => {}); flo[k] = im; } };
  const start = ({ root, ally, elem, big, rate, ko, flo: F }) => {
    const p0 = performance.now(), W = root.clientWidth, H = root.clientHeight, rr = root.getBoundingClientRect();
    if (W !== window.__bqStage.w || H !== window.__bqStage.h) return null;
    const foe = root.querySelector('.shake .foe img.art'), hurt = [...root.querySelectorAll('.bqp-hurt .h')];
    const hero = ally ? root.querySelector('.shake .hero') : foe, tgt = ally ? foe : hurt[hurt.length > 1 ? 1 : 0];
    if (!hero || !tgt || !tgt.complete || !tgt.naturalWidth) return null;
    // 動きの途中でない場所を測る(入りの動きを止めた形)
    root.classList.add('bqx'); const b0 = tgt.getBoundingClientRect(), h0 = hero.getBoundingClientRect();
    const box = { left: b0.left - rr.left, top: b0.top - rr.top, width: b0.width, height: b0.height }; box.right = box.left + box.width; box.bottom = box.top + box.height;
    const k = Math.min(box.width / tgt.naturalWidth, box.height / tgt.naturalHeight), th = tgt.naturalHeight * k;
    const feet = box.top + box.height / 2 + th / 2, E = { x: box.left + box.width / 2, y: feet - Math.max(70, th * 0.46) };
    const A = ally ? { x: h0.left - rr.left + h0.width * 0.54, y: h0.top - rr.top + h0.height * 0.36 } : { x: h0.left - rr.left + h0.width * 0.5, y: h0.top - rr.top + h0.height * 0.6 };
    const name = NAME[elem] || 'strike2', power = ally ? rate : 1 - rate * 0.55; // 成績が良いほど大きい。敵の攻撃は、よく防ぐほど小さい
    // 広がりは、敵の姿と数字が分かる大きさまで(社長 12/22)。必殺は元の作りがもう大きいので、上限を低くする
    const grow = Math.max(0.6, Math.min(big ? 0.98 : 1.45, (th / (big ? 300 : 190)) * (0.72 + 0.42 * power)));
    if (F && !flo['F-after']) return null;
    const hs = F ? { x: h0.left - rr.left + h0.width / 2, y: h0.top - rr.top + h0.height * 0.56, s: Math.min(h0.height, h0.width) * 0.94 } : null;
    const host = root.querySelector('.bqx-host'), shade = root.querySelector('.bqx-shade'), cam = root.querySelector('.shake');
    const cv = document.createElement('canvas'); cv.width = Math.round(W * (window.__bqRes || 1)); cv.height = Math.round(H * (window.__bqRes || 1)); host.appendChild(cv);
    document.body.appendChild(cap); const num = document.createElement('span'); num.textContent = '0'; cap.appendChild(num);
    const el = { cam, ctx: { canvas: cv }, img: proxy(tgt, box), num, shade, idle: document.createElement('i'), ring: cap, hpB: { style: {} } };
    let plan;
    try { plan = window.FX2.plan({ fx2: F ? (F.unique ? 'icebloom' : 'gust') : name, unique: F ? !!F.unique : big, ...(F ? { flo: hs, big: true, inplace: true } : {}), power: big ? 2 : 1, grow, dmg: 0, crit: false, ko, foeA: (q) => (ko && q > 330 ? 0 : 1), file: 'x', skill: '' }, { el, G: { A, E }, img: (k) => flo[k] || blank, setHp: () => {} }); } catch (e) { console.error('部品', e); num.remove(); return null; }
    const g = host.querySelector('canvas'); g.id = ''; g.style.cssText = ''; tgt.classList.add('bqx-hide'); if (F) hero.classList.add('bqx-hide');
    const hit = plan.hit, end = ko ? hit + 1900 : Math.max(1750, Math.min(2100, hit + 1180));
    // 使う子の動き: 溜め → 踏み込む(斬撃・打撃はぶつかるまで) → 戻る
    const ax = h0.left - rr.left + h0.width / 2, ay = h0.top - rr.top + h0.height / 2, dx = E.x - ax, dy = E.y - ay, sg = Math.sign(dx) || 1, contact = CONTACT.includes(name);
    const own = [], move = (e2, f, o) => { const a = e2.animate(f, { fill: 'both', ...o }); a.bqOwn = true; own.push(a); };
    move(hero, contact ? [
      { transform: 'none', offset: 0, easing: 'ease-out' }, { transform: `translate(${-sg * W * 0.04}px,${H * 0.015}px) rotate(${-sg * 5}deg) scale(1.04)`, offset: (hit * 0.55) / (hit + 420), easing: 'cubic-bezier(.7,0,1,.6)' },
      { transform: `translate(${dx * 0.66}px,${dy * 0.72}px) rotate(${sg * 8}deg) scale(${ally ? 0.66 : 1.2})`, offset: hit / (hit + 420), easing: 'ease-out' }, { transform: `translate(${dx * 0.58}px,${dy * 0.64}px) scale(${ally ? 0.68 : 1.16})`, offset: (hit + 110) / (hit + 420), easing: 'ease-in-out' }, { transform: 'none', offset: 1 }]
      : [{ transform: 'none', offset: 0, easing: 'ease-out' }, { transform: `translate(${-sg * W * 0.03}px,${H * 0.012}px) rotate(${-sg * 4}deg) scale(1.03)`, offset: (hit * 0.6) / (hit + 420), easing: 'ease-in' },
        { transform: `translate(${sg * W * 0.07}px,${-H * 0.03}px) rotate(${sg * 5}deg) scale(${ally ? 0.97 : 1.12})`, offset: (hit * 0.82) / (hit + 420), easing: 'ease-out' }, { transform: 'none', offset: 1 }], { duration: hit + 420 });
    // 全員に当たる敵の技: 真ん中の子は部品が描く。ほかの2体は少し遅れてのけぞる
    if (!ally) hurt.filter((x) => x !== tgt).forEach((x, i) => move(x, [{ transform: 'none' }, { transform: `translate(${-sg * 14}px,8px) rotate(${-sg * 7}deg)`, filter: 'brightness(2)' }, { transform: 'none' }], { duration: 420, delay: hit + 60 + i * 60, fill: 'backwards' }));
    // とどめ: 敵の絵を場面の側へ返して、崩れる動きを出す
    let raf = 0, dead = false, back = false; const t0 = performance.now();
    window.__bqPrep = (window.__bqPrep || []); window.__bqPrep.push([name, Math.round(t0 - p0)]);
    const step = () => { if (dead) return; const t = performance.now() - t0; if (ko && !back && t > hit + 330) { back = true; tgt.classList.remove('bqx-hide'); } if (t < plan.len) { plan.live(t); raf = requestAnimationFrame(step); } else { shade.style.opacity = 0; g.style.visibility = 'hidden'; if (!back) tgt.classList.remove('bqx-hide'); hero.classList.remove('bqx-hide'); } };
    step();
    const se = plan.se.filter(([, s]) => s && s !== '@fantasy-magic-spell'); window.__bqGain = Object.fromEntries(se.map(([, s, v]) => [s, v]));
    return { hit, end, se, elem: name, stop: () => { dead = true; cancelAnimationFrame(raf); own.forEach((a) => a.cancel()); window.FX2.release(); num.remove(); cap.remove(); g.remove(); tgt.classList.remove('bqx-hide'); hero.classList.remove('bqx-hide'); } };
  };
  window.__mhBeatQuestFx = { start, prepare };
};
module.exports = { patch, kit };
