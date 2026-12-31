// ===== モンサクの試合の新しい画面(2026-12-23 社長「この形で進める」「この形で広げる」) =====
// 受け持ち: 会場8つの絵・上の帯・技名の札・実況・下の技の札とボタン・縦と横の並び。モンスターの動きと技は別の部品(56-monsuc-boutfx-*.jsx)
// 使うのは MonsucArena だけ(助手マスモン対戦と応援の試合は今までの画面)。計算・1手の長さ・保存は持たない。選んだ手は今までと同じ形で芯へ渡す
// 公開の印 RELEASE_FLAGS.monsucBoutNew(偽)の後ろ。monsucBeta4 とは別(大型アップデートに間に合わなければ、この画面だけ後から出す)。見本を撮るときだけ window.__MSX_BOUT = true
// 重さ比べ(56-monsuc-boutperf.jsx)が流している間だけ、window.__MSX_BOUT の true / false で決める
// メモリの少ない端末(fxLowMemoryDevice・10-core.jsx・4GB 以下と教えてくる端末)では、印が入でも今までの試合を出す。画面・描く面・技の動きのファイル・音は、どれもここが真の時だけ用意される
const msxBoutOn = () => { const f = typeof window !== 'undefined' ? window.__MSX_BOUT : undefined; return typeof f === 'boolean' ? f : typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monsucBoutNew === true && !(typeof fxLowMemoryDevice === 'function' && fxLowMemoryDevice()); };
// 客席の彩度を抑え、中央の奥から光が差すようにする。床は別の層なので端だけを落とす。
function msxArenaLight(x, floor = false) {
  x.save();
  x.globalCompositeOperation = 'source-atop';
  const light = x.createRadialGradient(.5, .52, .04, .5, .52, .62);
  light.addColorStop(0, floor ? '#ffde8a33' : '#ffc66930');
  light.addColorStop(.58, floor ? '#53200412' : '#3b203750');
  light.addColorStop(1, floor ? '#34122d80' : '#24132c96');
  x.fillStyle = light;
  x.fillRect(-.1, 0, 1.2, 1);
  x.restore();
}

// 会場の絵(元の道具: tools/ui/render-kit/arena.py と pack.py)。1会場 = sky・back・c1・c2・floor の5枚
const MSX_BOUT_ART = Object.freeze({ imageDir: 'images/success/bout', layers: ['sky', 'floor', 'back', 'c1', 'c2'] });
// back = 奥の絵の上の位置と高さ / c = 観客の帯の上の位置(どちらも正方形の絵の高さに対する割合)/ fire = 松明の光(無い会場は null)/ shade・a = 客席にかぶせる暗さ / vig・va = 上のふちの暗さ
const MSX_BOUT_TALL = { back: [0, 0.77], c: 0.27 }; const MSX_BOUT_LOW = { back: [0.13, 0.64], c: 0.33 };
const MSX_BOUT_VENUES = Object.freeze({
  debut: { ...MSX_BOUT_LOW, fire: null, shade: '30,58,74', a: 0.08, vig: '15,58,106', va: 0.3 },
  cup: { ...MSX_BOUT_LOW, fire: ['255,207,106', '255,138,44'], shade: '42,20,68', a: 0.22, vig: '26,11,34', va: 0.6 },
  hero: { ...MSX_BOUT_TALL, fire: ['255,207,106', '255,122,44'], shade: '22,10,46', a: 0.16, vig: '26,11,34', va: 0.42 },
  summit: { ...MSX_BOUT_TALL, fire: ['200,240,255', '74,156,255'], shade: '26,42,106', a: 0.1, vig: '26,31,106', va: 0.34 },
  stadium: { ...MSX_BOUT_TALL, fire: null, shade: '26,52,80', a: 0.08, vig: '15,58,106', va: 0.3 },
  'stadium-cup': { ...MSX_BOUT_TALL, fire: null, shade: '42,26,64', a: 0.1, vig: '42,20,68', va: 0.34 },
  'stadium-hero': { ...MSX_BOUT_TALL, fire: null, shade: '16,26,74', a: 0.1, vig: '10,15,58', va: 0.34 },
  'stadium-summit': { ...MSX_BOUT_TALL, fire: null, shade: '16,26,90', a: 0.08, vig: '15,26,90', va: 0.3 },
});
// 大会の段(info.venue)と、選んだ背景(闘技場 / スタジアム)から会場を決める。知らない段は、ふつうの大会
const msxBoutVenue = (venue, bg) => {
  const v = venue === 'debut' || venue === 'hero' || venue === 'summit' ? venue : 'cup';
  if (msaBgNorm(bg) !== 'stadium') return v;
  return v === 'debut' ? 'stadium' : `stadium-${v}`;
};
const MSX_BOUT_FIRE = [[0.037, 0.562], [0.199, 0.558], [0.333, 0.522], [0.666, 0.522], [0.798, 0.558], [0.965, 0.562]];

// 会場を1枚の canvas に描く。描き直すのは、大きさが変わった時と、観客の番(毎秒4回)だけ。画面が裏のあいだは描かない
//   モンスターの動きの部品が自分で会場を描くときは、これを出さない(WebGL が使えない端末の控えにもなる)
//   zoom … 間合いで寄る倍率(足もとを中心に)。CSS で拡大し続けると画面の合成が重いので、替わる間だけ canvas の中で描き直す
function MsxBoutScene({ venue, still = false, zoom = 1 }) {
  const ref = useRef(null); const zoomTo = useRef(null); const zoomRef = useRef(zoom); zoomRef.current = zoom;
  useEffect(() => {
    const cv = ref.current; const box = cv && cv.parentElement; if (!cv || !box) return undefined;
    const V = MSX_BOUT_VENUES[venue] || MSX_BOUT_VENUES.cup; const N = 1080; const Y0 = N * V.back[0]; const BH = Math.round(N * V.back[1]);
    const x = cv.getContext('2d', { alpha: false }); if (!x) return undefined;
    let dead = false; let timer = 0; let ph = 0; let src = null; let bake = null; let W = 0; let H = 0; let D = 1; let z = zoomRef.current; let raf = 0;
    const load = (n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = `${MSX_BOUT_ART.imageDir}/${venue}/${n}.webp`; });
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
    // 絵を画面の細かさの大きさで写し、客席の暗さをかぶせる(毎回の縮め直しをなくす)。top = 正方形の絵の中の、上の位置
    const shaded = (im, u, top) => {
      const c = canvas(im.naturalWidth * (N / im.naturalWidth) * u, im.naturalHeight * (N / im.naturalWidth) * u); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(im, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-atop';
      const s = g.createLinearGradient(0, (Y0 - top) * u, 0, (N * 0.75 - top) * u); [[0, 0], [0.3, V.a], [0.8, V.a * 0.9], [1, 0]].forEach(([p, a]) => s.addColorStop(p, `rgba(${V.shade},${a})`));
      g.fillStyle = s; g.fillRect(0, 0, c.width, c.height); return c;
    };
    // 動かない物(空・床・奥)を1枚に焼き、観客2枚と松明の光1枚を別に持つ。大きさが変わった時だけ作り直す
    const make = () => {
      if (!src || !W || !H) return;
      const w = W * D; const h = H * D; const S = Math.max(w * 1.12, h * 1.05); const L = (w - S) / 2; const T = h * MSX_BOUT_GROUND - S * 0.8; const u = S / N;
      const base = canvas(w, h); const b = base.getContext('2d', { alpha: false }); b.imageSmoothingQuality = 'high';
      b.drawImage(src.sky, L - S * 0.15, T - S * 0.12, S * 1.3, S * 0.65); b.drawImage(src.floor, L, T + S * 0.64, S, S * 0.36); b.save(); b.translate(L, T + S * .64); b.scale(S, S * .36); msxArenaLight(b, true); b.restore(); b.drawImage(shaded(src.back, u, Y0), L, T + Y0 * u);
      const v = b.createLinearGradient(0, 0, 0, h * 0.24); v.addColorStop(0, `rgba(${V.vig},${V.va})`); v.addColorStop(1, `rgba(${V.vig},0)`);
      const crowd = src.crowd.map((c) => shaded(c, u, N * V.c)); let glow = null;
      if (V.fire) {
        const r = S * 0.1; glow = canvas(r * 2, r * 2); const q = glow.getContext('2d'); const g = q.createRadialGradient(r, r, 0, r, r, r);
        g.addColorStop(0, `rgba(${V.fire[0]},.4)`); g.addColorStop(0.34, `rgba(${V.fire[1]},.18)`); g.addColorStop(1, `rgba(${V.fire[1]},0)`); q.fillStyle = g; q.fillRect(0, 0, r * 2, r * 2);
      }
      const y0 = Math.max(0, Math.floor(T + (N * V.c - 4) * u)); // 描き直すのは、観客と松明のある帯だけ
      const y1 = Math.min(h, Math.ceil(Math.max(T + N * V.c * u + Math.max(0, ...crowd.map((c) => c.height)), V.fire ? T + S * 0.69 : 0)));
      bake = { base, crowd, glow, vig: v, S, L, T, u, w, h, y0, y1 };
      draw(true);
    };
    const draw = (all) => {
      if (!bake) return;
      const { base, crowd, glow, vig, S, L, T, u, w, h, y0, y1 } = bake; if (y1 <= y0) return;
      const full = all === true || z !== 1; const zoomed = () => x.setTransform(z, 0, 0, z, w / 2 * (1 - z), h * MSX_BOUT_GROUND * (1 - z));
      x.save(); if (!full) { x.beginPath(); x.rect(0, y0, w, y1 - y0); x.clip(); } zoomed();
      if (full) x.drawImage(base, 0, 0); else x.drawImage(base, 0, y0, w, y1 - y0, 0, y0, w, y1 - y0);
      crowd.forEach((c, i) => x.drawImage(c, Math.round(L), Math.round(T + (N * V.c - Math.abs(Math.sin(ph * (i ? 0.86 : 1) + i * 1.9)) * 2.4) * u)));
      x.save(); x.translate(L, T); x.scale(S, S); x.beginPath(); x.rect(0, 0, 1, .69); x.clip(); msxArenaLight(x); x.restore();
      if (glow) {
        x.globalCompositeOperation = 'lighter';
        MSX_BOUT_FIRE.forEach(([fx, fy], i) => { const r = S * 0.1 * (1 + 0.1 * Math.sin(ph * 2.3 + i * 2.1)); x.drawImage(glow, L + S * fx - r, T + S * fy - r, r * 2, r * 2); });
        x.globalCompositeOperation = 'source-over';
      }
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = vig; if (full) x.fillRect(0, 0, w, h * 0.24); else if (y0 < h * 0.24) x.fillRect(0, y0, w, h * 0.24 - y0);
      x.restore();
    };
    zoomTo.current = (to) => {
      cancelAnimationFrame(raf); const from = z; if (from === to) return; if (still) { z = to; draw(true); return; }
      const t0 = performance.now(); const step = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / 640)); z = p >= 1 ? to : from + (to - from) * (1 - (1 - p) ** 3); draw(true); if (p < 1 && !dead) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
    };
    const size = () => { const w = box.clientWidth; const h = box.clientHeight; const d = Math.min(1.5, window.devicePixelRatio || 1); if (!w || !h || (w === W && h === H && d === D)) return; W = w; H = h; D = d; cv.width = Math.round(W * D); cv.height = Math.round(H * D); make(); };
    Promise.all(MSX_BOUT_ART.layers.map(load)).then(([sky, floor, back, c1, c2]) => {
      if (dead || !sky || !floor || !back) return;
      src = { sky, floor, back, crowd: [c1, c2].filter(Boolean) }; size(); make();
      if (!still) timer = setInterval(() => { if (document.hidden) return; ph += 0.6; draw(); }, 250);
    });
    size(); const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(size) : null; if (ro) ro.observe(box); else window.addEventListener('resize', size);
    return () => { dead = true; zoomTo.current = null; cancelAnimationFrame(raf); if (timer) clearInterval(timer); if (ro) ro.disconnect(); else window.removeEventListener('resize', size); cv.width = 1; cv.height = 1; src = null; bake = null; };
  }, [venue, still]);
  useEffect(() => { if (zoomTo.current) zoomTo.current(zoom); }, [zoom]);
  return <canvas ref={ref} className="mbv-scene" aria-hidden="true" data-mbv-scene={venue}/>;
}
const MSX_BOUT_GROUND = 0.8; // 足もとの高さ(場の高さに対する割合)。CSS の --msa-gb(下からの割合)と対

// 上の帯(顔・名前・ライフ・ガッツ)。数字の減り方は今までの MsaGauge のまま
function MsxBoutHud({ side, member, hp, maxHp, guts, gutsMax, delay, sf, reduce, tags, low = '', crit = 0 }) { // crit … 会心の番の、当たる時刻(場の低い縦では、会心の帯が出たら増減の札をしまう)
  // low … 技の番('own' = 技を出した側 / 'foe' = 受けた側)
  return (
    <div className={`mbv-hud ${side}${low ? ` low ${low}` : ''}${crit ? ' crit' : ''}`} style={crit ? { '--hit': `${crit}ms` } : undefined} data-msa-hud={side}>
      <div className="fc">{member && typeof MsxMonFace === 'function' ? <MsxMonFace species={member.species} colors={member.colors}/> : null}</div>
      <div className={`nm${member && String(member.name || '').length > 6 ? ' ln' : ''}`} data-msa-tn="">{member ? member.name : ''}</div>
      <MsaGauge kind="hp" value={hp} max={maxHp} delay={delay} sf={sf} reduce={reduce} every={48}/>
      <MsaGauge kind="gt" value={guts} max={gutsMax} delay={delay} sf={sf} reduce={reduce} every={48}/>
      <div className="msa-gtags">{tags}</div>
    </div>
  );
}
function MsxBoutRound({ r, max }) { return <div className="mbv-round" data-msa-round={r}><small>ラウンド</small><b>{r || 1}</b>{max ? <em>/{max}</em> : null}</div>; }
// いまの間合いの石(2体のまん中の足もと)
function MsxBoutDist({ d, x }) { return <div className="mbv-dist" data-msa-dist style={{ left: `${x * 100}%` }}><span className="cur">{MSA_DC_DIST[d]}</span></div>; }
// 大技の帯で、長い技名(9字から)を2行に分ける。言葉の切れ目(msaTechNameParts)で、2行の長さがいちばんそろう所。切れ目の無いカタカナの名前は、頭の言葉で分ける
const MSX_BOUT_HEADS = Object.freeze(['カオスファイト', 'アストラル', 'カオス', 'ノヴァ', 'ダーク', 'メロディ', 'ライジング', 'クリムゾン', 'スウィート', 'マリーランド', 'ムーンサルト', 'バコ・ベリー', 'ホーリー', 'フライング', 'コンビ', 'ギガ', 'ファイト', 'シングル', 'ミラージュ', 'スタナー', 'フォルター', 'アクシズ', 'プレゼント', 'ドルフィン', 'クリスタル', 'ホワイト', 'メリー', 'ワンダー', 'パピヨン', 'エターナル', 'シャドウ', 'ピコピコ', '大きな', 'グリン', 'シールド', 'モーニング', 'レクイエム', 'デュアル', 'エクリプス', 'セイクリッド', 'ツイン', 'ダイスキ', 'アビスヒール', 'セラフハイ', 'ガッチョ', 'キャンディ', 'ブラックノート', 'ナイトメア', 'ぞうさん']);
const msxBoutNameLines = (name, over = 8) => {
  const nm = String(name || ''); if (msaTnEm(nm) <= over) return null;
  const h = MSX_BOUT_HEADS.find((x) => nm.startsWith(x) && nm.length > x.length + 1 && !/[ー・]/.test(nm[x.length])); if (h) return [h, nm.slice(h.length)];
  const ps = msaTechNameParts(nm); if (ps.length < 2) return null;
  let best = null; for (let i = 1; i < ps.length; i++) { const l = [ps.slice(0, i).join(''), ps.slice(i).join('')]; const w = Math.max(...l.map(msaTnEm)); if (!best || w < best.w) best = { w, l }; }
  return best.l;
};
// 技名の札。--n = 技名の字の数(札の幅に入る所まで字を縮める。折らない)
function MsxBoutPlate({ side, kind, p, guts, name, big, rank, at }) {
  return (
    <div className={`mbv-plate ${side}${big ? ' big' : ''}`} data-msa-cut={p == null ? '' : p} data-msa-rank={rank} style={{ '--n': Math.max(1, msaTnEm(name)).toFixed(2), ...(at ? { animationDelay: `${at}ms` } : null) }}>
      <small><i>{big ? '大技・' : ''}{kind === 'pow' ? 'ちから技' : 'かしこさ技'}{p != null || guts ? '・' : ''}</i>{[p != null ? `命中 ${p}%` : '', guts ? `ガッツ −${guts}` : ''].filter(Boolean).join('・')}</small><b>{name}</b>
    </div>
  );
}

// 札の中身を決める: 代表の技。いまの間合いで別の技を使ったときは、使った技を出す(観戦で何を撃ったか分かるように・今までの札と同じ)
const msxBoutTechAt = (row, d) => {
  const at = msaTechsAt(row.list, d); const used = row.lastMove && d === row.dist ? at.find((t) => t.id === row.lastMove) : null;
  const t = used || at.find((x) => x.id === (row.rep || [])[d]) || msaRepOf(row.list, d, null);
  const hp = t ? Number(row.hitAt ? row.hitAt(t, d) : t.hit) : NaN;
  const to = t && Number.isInteger(t.moveTo) ? t.moveTo : null;
  return { t, used: !!used, n: at.length, hit: Number.isFinite(hp) ? Math.round(hp) : null, to, foe: to != null && Array.isArray(t.dist) && t.dist.length > 0 && to > Math.min(...t.dist) };
};
// 命中が、前の番より上がった・下がった印(同じ技のあいだだけ)。覚える場所と決まりは今までの札と同じ(MSA_DC_HIT_MEMO・1分より前は別の試合)
function MsxBoutDir({ side, d, t, v }) {
  if (!t || v == null) return null;
  const k = `${side}:${d}`; const m0 = MSA_DC_HIT_MEMO[k]; const m = m0 && m0.id === t.id && Date.now() - m0.at < 60000 ? m0 : null;
  const dir = !m ? '' : v > m.v ? 'up' : v < m.v ? 'down' : m.dir;
  MSA_DC_HIT_MEMO[k] = { id: t.id, v, dir, at: Date.now() };
  return dir ? <i className={`hd ${dir}`} data-msa-dc-hit={dir} role="img" aria-label={dir === 'up' ? '前の番より上がった' : '前の番より下がった'}>{dir === 'up' ? '▲' : '▼'}</i> : null;
}
// 相手の札の技名。幅が狭いので、長い名前は2行に分け、字(10〜12px)と字の間で幅に合わせる(切らない)
function MsxBoutFoeName({ name }) {
  const l = msxBoutNameLines(name, 7); if (!l) return <MsaTechName name={name}/>;
  return <span className="tn2" data-mbv-foename="">{l.map((t, i) => <i key={i} style={{ '--n': Math.max(1, msaTnEm(t.replace(/・$/, ''))).toFixed(2) }}>{t}</i>)}</span>;
}
function MsxBoutFoeRow({ row }) {
  return (
    <div className="mbv-foe" data-msa-foe data-msa-danger={row.danger || 0}>
      <span className="h">相手<br/>の技</span>
      {[0, 1, 2, 3].map((d) => { const c = msxBoutTechAt(row, d); return (
        <button key={d} type="button" className={d === row.dist ? 'now' : ''} data-msa-dc-card={d} disabled={!c.t || !row.onOpen} onClick={() => { if (c.t && row.onOpen) row.onOpen(d); }}>
          {c.n > 1 ? <em>ほか{c.n - 1}</em> : null}<span><b>{MSA_DC_DIST[d]}</b>{c.t ? <>{c.hit != null ? c.hit : '—'}%<MsxBoutDir side="B" d={d} t={c.t} v={c.hit}/></> : ''}</span>{c.t ? <MsxBoutFoeName name={c.t.name}/> : <span className="no">なし</span>}
        </button>); })}
    </div>
  );
}
//   adj … 隣の間合いへ動いてから撃てる(移動攻撃のある試合)ときの、押せる印
function MsxBoutCards({ row, side = 'A', hintId = null, busy = false, adj = null }) {
  return (
    <div className="mbv-cards" data-msa-dc={side}>
      {[0, 1, 2, 3].map((d) => {
        const c = msxBoutTechAt(row, d); const t = c.t; const now = d === row.dist; const short = !!t && Number.isFinite(row.guts) && row.guts < t.guts;
        const hint = !!t && now && !!hintId && msaTechsAt(row.list, d).some((x) => x.id === hintId);
        return (
          <button key={d} type="button" className={`${now && t ? 'now' : adj && adj(d) ? 'adj' : ''}${now && !t ? ' at' : ''}${c.used ? ' use' : ''}${short ? ' short' : ''}${hint ? ' hint' : ''}`} data-msa-dc-card={d} data-msa-dc-rep={t ? t.id : ''} disabled={!t || busy || !row.onOpen} onClick={() => { if (t && !busy && row.onOpen) row.onOpen(d); }}>
            <span className="d"><b>{MSA_DC_DIST[d]}</b>{c.to != null ? <i className={c.foe ? 'kb' : ''} data-msa-dc-move={c.to}>{c.foe ? `相手を${MSA_DC_DIST[c.to]}へ` : `${MSA_DC_DIST[c.to]}へ動く`}</i> : null}</span>
            {hint ? <em className="hi">おすすめ</em> : c.n > 1 ? <em>ほか{c.n - 1}</em> : null}
            {t ? <><MsaTechName name={t.name}/><span className="s"><span className="ht"><i>命中</i><b>{c.hit != null ? c.hit : '—'}%</b><MsxBoutDir side={side} d={d} t={t} v={c.hit}/></span><span className={short ? 'ng' : ''}>ガッツ{t.guts}</span>{t.base ? <span>威力<MsaGradeTxt k="power" v={t.base.power}/></span> : null}</span></> : <span className="no">使える技なし</span>}
          </button>
        );
      })}
    </div>
  );
}

// 自分の手番の操作。芯へ渡す手の形は MsxManualBar と同じ(tech / moveAtk / move / blow / guard / charge / enter)
function MsxBoutBar({ opt, onPick, busy, sheet, setSheet }) {
  if (!opt) return null;
  const go = (c) => { if (!busy && onPick) onPick(c); };
  const isHint = (c) => !!(c && opt.hint && opt.hint.type === c.type && (c.key == null || opt.hint.key === c.key) && (c.step == null || opt.hint.step === c.step) && (c.to == null || opt.hint.to === c.to));
  if (opt.kind === 'enter') return (
    <div className="mbv-enter" data-msxm="enter"><p>次に出すモンスターを選んでください</p><div>{opt.enter.map((x) => <button key={x.to} type="button" disabled={!x.ok || busy} onClick={() => go({ type: 'enter', to: x.to })}>{x.name}<small>ライフ {x.hp}/{x.maxHp}</small></button>)}</div></div>
  );
  const items = msxTechItems(opt); const rep = msaRepIds(items, null);
  const hitAt = (t, d) => (Array.isArray(t.pd) && Number.isFinite(t.pd[d]) ? t.pd[d] : t.hit);
  const sd = sheet === 'all' ? null : sheet; const sheetOn = sheet != null && (sheet === 'all' || msaTechsAt(items, sheet).length > 0);
  const here = !busy && (sd == null || sd === opt.dist);
  const step = !busy && sd != null && Array.isArray(opt.moveAtk) && Math.abs(sd - opt.dist) === 1 ? sd - opt.dist : 0;
  const maOf = (t) => (step ? opt.moveAtk.find((x) => x.step === step && x.key === t.id) || null : null);
  const pct = (v) => Math.round((Number(v) || 0) * 100);
  const back = opt.move.find((m) => m.step > 0); const fwd = opt.move.find((m) => m.step < 0); const near = !!(opt.blow && opt.blow.near);
  const sub = (m) => (m.to < 0 || m.to > 3 ? '行けない' : Number.isFinite(m.guts) ? `ガッツ −${m.guts}` : `${MSA_DC_DIST[m.to]}へ`);
  const mv = (m, label) => (m ? <button type="button" data-msxm-move={m.step} className={isHint(m) ? 'hint' : ''} disabled={!m.ok || busy} onClick={() => go({ type: 'move', step: m.step })}>{label}<small>{sub(m)}</small></button> : <span/>);
  return (
    <div className={`mbv-bar${busy ? ' busy' : ''}`} data-msxm="act">
      <MsxBoutCards side="manual" busy={busy} hintId={opt.hint && opt.hint.type === 'tech' ? opt.hint.key : null} adj={Array.isArray(opt.moveAtk) ? (d) => Math.abs(d - opt.dist) === 1 && opt.moveAtk.some((x) => x.step === d - opt.dist && x.ok) : null}
        row={{ list: items, rep, dist: opt.dist, guts: opt.guts, hitAt, onOpen: (d) => setSheet(d) }}/>
      {/* 零の間合いでは前へ行けないので、「前進」の場所に「吹き飛ばし」を出す(吹き飛ばしは零だけの手) */}
      <div className="mbv-ops" data-msxm-ops>
        {mv(back, '◀ 後退')}
        <button type="button" className={isHint(opt.guard) ? 'hint' : ''} disabled={busy} onClick={() => go({ type: 'guard' })}>ガード<small>次の番まで</small></button>
        <button type="button" className={isHint(opt.charge) ? 'hint' : ''} disabled={!opt.charge.ok || busy} onClick={() => go({ type: 'charge' })}>ためる<small>{!opt.charge.ok ? 'ためられない' : Number.isFinite(opt.charge.add) ? `ガッツ +${opt.charge.add}` : 'ガッツ回復'}</small></button>
        {near ? <button type="button" data-msxm-blow="" className={`lg${isHint(opt.blow) ? ' hint' : ''}`} disabled={!opt.blow.ok || busy} onClick={() => go({ type: 'blow' })}>吹き飛ばし<small>{opt.blow.wait ? '相手の手のあと' : `ガッツ −${opt.blow.guts}`}</small></button> : mv(fwd, '前進 ▶')}
      </div>
      {sheetOn ? (
        <MsaTechSheet wood title={sd == null ? `技(${items.length})` : `${MSA_DC_DIST[sd]}の技`} list={items} d={sd} dist={opt.dist} rep={rep} hintId={opt.hint && opt.hint.type === 'tech' ? opt.hint.key : null}
          onUse={here ? (t) => { setSheet(null); go({ type: 'tech', key: t.id }); } : step ? (t) => { setSheet(null); go({ type: 'moveAtk', step, key: t.id }); } : null}
          usable={step ? (t) => !!(maOf(t) && maOf(t).ok) : (t) => t.ok}
          useNote={step ? (t) => { const m = maOf(t); return !m ? '' : m.need > 0 ? `(あと${m.need})` : '(相手の手のあと)'; } : (t) => (!t.reach ? '(いまは届かない)' : `(あと${t.need})`)}
          hitAt={step ? (t, dd) => { const m = maOf(t); return m ? m.p : hitAt(t, dd); } : hitAt}
          gutsOf={step ? (t) => { const m = maOf(t); return m ? `移動${m.moveGuts}＋技${m.techGuts}` : t.guts; } : null}
          noteText={step ? `移動攻撃: ${MSA_DC_DIST[sd]}へ動いてから撃つ(威力${pct(opt.moveAtkPow)}%・命中−${pct(opt.moveAtkHit)})。相手が動いて間合いがずれると、1つごとに威力と命中が${pct(opt.moveAtkOff)}%下がる` : null}
          onClose={() => setSheet(null)} host="manual"/>
      ) : null}
    </div>
  );
}
// 道具の段の、オートと背景の切り替え
function MsxBoutSwitch({ kind, on, label, now, aria, onClick }) { return <button type="button" className={`sw${on ? ' on' : ''}`} {...{ [`data-msa-${kind}`]: now }} aria-label={aria} onClick={onClick}>{label}<small>{on ? '入' : { manual: '切', arena: '闘技場', stadium: 'スタジアム' }[now]}</small></button>; }

// 試合の画面の並べ方。縦 = 場 → 相手の技 → 自分の技 → 操作 → 道具 / 横の低い画面 = 左に場・右に下の段
//   受け口は MsaMatchView と同じ(head・why は場の上に重ねない: 大会名は始まりの幕と実況に出る)。場は残った高さを全部使う
function MsxBoutView({ mode, attrs, foe, stage, say, mine, controls, tools, overlay, ended = false }) {
  const ref = useRef(null); const desk = useRef(null);
  useEffect(() => { if (ref.current) msaFitTechNames(ref.current); });
  const rows = (Array.isArray(tools) ? tools : [tools]).filter(Boolean);
  // 決着のあとも、下の段は最後の形のまま暗くして残す(消すと場の大きさが急に変わり、とどめの見せ場が跳ねる)
  if (!ended || !desk.current) desk.current = <>
    {foe && foe.list && foe.list.length ? <MsxBoutFoeRow row={foe}/> : null}
    {mine && mine.list && mine.list.length ? <MsxBoutCards row={mine}/> : null}
    {controls}
    {rows.map((r, i) => <div key={i} className="mbv-tools" data-msa-tools={i + 1}>{r}</div>)}
  </>;
  return (
    <div ref={ref} className="mbv" data-msa-mv data-msa-mode={mode} {...(attrs || {})}>
      <style>{MSA_CSS}{MSA_SHOW_CSS}{MSX_BOUT_CSS}</style>
      <div className={`mbv-main${ended ? ' mbv-ended' : ''}`} data-msa-main><div className="mbv-box" data-msa-stagebox>{stage}</div>{say != null ? <div className="mbv-say" data-msa-say><span>{say}</span></div> : null}</div>
      <div className={`mbv-desk${ended ? ' done' : ''}`} data-msa-side inert={ended ? '' : undefined}>{desk.current}</div>
      {overlay}
    </div>
  );
}

const msxBoutKit = (k) => `url(images/success/kit/${k}.webp)`;
const MSX_BOUT_CSS = `
.msc-root:has(>.mbv),.msc-root:has(.mbv){padding:0!important;overflow:hidden;background:#1c120b}
.mbv{position:absolute;inset:0;display:flex;flex-direction:column;color:#fff;font-weight:800;background:#1c120b;--safe:env(safe-area-inset-top,0px)}.mbv *{box-sizing:border-box}
.mbv-main{position:relative;flex:1 1 0;min-height:200px}.mbv-box{position:absolute;inset:0}
.mbv .msa-stage,.mbv .msa-stage.fill{height:100%;min-height:0;border-radius:0;--msa-gb:20%}
.mbv-scene{position:absolute;inset:0;width:100%;height:100%;display:block}
.mbv .msa-stage.big .msa-bg{background:none;transition:none}
.mbv .msa-floor,.mbv .msa-spot::after{display:none}
.mbv .msa-spot{width:92px;height:23px;margin-left:-46px;border:2.5px solid #ffd35ad9;background:#ffd35a33;box-shadow:none;bottom:calc(20% - 13px)!important;opacity:0}.mbv .msa-spot.on{opacity:1}.mbv .msa-spot.on.lb{border-color:#ff7a5cd9;background:#ff7a5c33}
.mbv-hud{position:absolute;top:calc(8px + var(--safe));z-index:8;width:calc(50% - 35px);padding-left:40px;pointer-events:none;color:#fff}.mbv-hud.A{left:8px}.mbv-hud.B{right:8px;padding:0 40px 0 0;text-align:right}
.mbv-hud .fc{position:absolute;left:-2px;top:6px;width:48px;height:48px;z-index:2;border-radius:50%;overflow:hidden;background:radial-gradient(#ffe7b0,#c9843a);border:3px solid #ffd976;box-shadow:0 0 0 2px #6b3a14,0 3px 5px #000a}.mbv-hud.B .fc{left:auto;right:-2px;background:radial-gradient(#ffd2b8,#a8452e)}.mbv-hud .fc :is(img,canvas){width:100%;height:100%;object-fit:cover;display:block}
.mbv-hud .nm{font-size:14px;font-weight:900;line-height:20px;margin-top:-2px;padding:0 6px 0 10px;text-shadow:0 1px 0 #2b1708,0 0 4px #2b1708,0 0 4px #2b1708;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mbv-hud .msa-g{position:relative;display:block;height:18px;width:auto;margin-left:-2px}.mbv-hud.B .msa-g{margin:0 -2px 0 0}
.mbv-hud .msa-g .msa-gbar{height:100%;border:0;border-radius:0 9px 9px 0;background:#1a0c06;--rim:0 0 0 2px #ffd976,0 0 0 3.5px #6b3a14,0 4px 5px #0008;box-shadow:var(--rim)}.mbv-hud.B .msa-gbar{border-radius:9px 0 0 9px}
.mbv-hud.B .msa-gbar i{transform-origin:100% 50%}.mbv-hud .msa-gbar i.lag{background:#ffefc0}.mbv-hud .msa-gbar i.cur{background:linear-gradient(#c8ff9a,#4fc23a 45%,#2b8a24)}.mbv-hud .msa-g.low .msa-gbar i.cur{background:linear-gradient(#ffc08a,#f0502c 45%,#b01f16)}
.mbv-hud .msa-g.gt{height:13px;margin:6px 16px 0 -2px}.mbv-hud.B .msa-g.gt{margin:6px -2px 0 16px}.mbv-hud .msa-g.gt .msa-gbar{height:100%;border-radius:0 7px 7px 0}.mbv-hud.B .msa-g.gt .msa-gbar{border-radius:7px 0 0 7px}.mbv-hud .msa-g.gt .msa-gbar i.cur{background:linear-gradient(#fff0a0,#ffb92e 45%,#d97a10)}
.mbv-hud .msa-g>b{position:absolute;inset:0 8px 0 14px;min-width:0;font-size:14px;line-height:18px;color:#fff;text-align:right!important;-webkit-text-stroke:3px #2b1708;paint-order:stroke fill;text-shadow:none}.mbv-hud.B .msa-g>b{inset:0 14px 0 8px;text-align:left!important}.mbv-hud .msa-g>b{white-space:nowrap}.mbv-hud .msa-g.gt>b{font-size:12px;line-height:13px}.mbv-hud .msa-g b .msa-gl{font-size:11px;margin-right:3px;color:inherit}.mbv-hud .msa-g b .msa-gl.hp{display:none}
/* 技の札が出ている間は、増減の小さい札を技の札の下へ */.mbv-hud .msa-gtags{margin-top:6px}.mbv-hud.low .msa-gtags{margin-top:64px}.mbv-hud.B .msa-gtags{justify-content:flex-end}.mbv-hud .msa-gt{font-size:11px;line-height:16px;border-radius:5px;background:#3a2010e6;color:#ffe9b8}.mbv-hud .msa-gt.up{background:#ffd35a;color:#422006}
.mbv-round{position:absolute;left:50%;top:calc(8px + var(--safe));z-index:8;width:58px;height:58px;margin-left:-29px;border-radius:50%;text-align:center;line-height:1;color:#ffe9b8;pointer-events:none;background:radial-gradient(#8a5228,#4a2710 72%);border:3px solid #ffd976;box-shadow:0 0 0 2px #6b3a14,inset 0 0 0 2px #2b1708,0 4px 6px #0009}.mbv-round small{display:block;margin-top:7px;font-size:9px;font-weight:800}.mbv-round b{display:block;font-size:22px;font-weight:900;text-shadow:0 2px 0 #2b1708}.mbv-round em{display:block;font-style:normal;font-size:10px}
.mbv-dist{position:absolute;bottom:max(50px,calc(20% - 32px));z-index:1;transform:translateX(-50%);pointer-events:none}.mbv-dist span{display:grid;place-items:center;width:46px;height:30px;border-radius:50%;font-size:19px;font-weight:900;color:#5a2508;background:radial-gradient(#fff6d2,#f3c65a);box-shadow:0 0 0 2px #7a4316,0 4px 0 2px #4a2608}
.mbv-plate{position:absolute;top:calc(74px + var(--safe));z-index:8;max-width:76%;border:7px solid;border-image:${msxBoutKit('foot')} 40 fill/11px stretch;padding:0 5px;color:#fff3d2;pointer-events:none;animation:mbvPl .22s cubic-bezier(.2,1.4,.4,1) both}.mbv-plate.A{left:6px;--fx:-60px}.mbv-plate.B{right:6px;text-align:right;--fx:60px}
.mbv-plate b{display:block;white-space:nowrap;font-size:min(18px,calc((76vw - 30px) / var(--n,1)));font-weight:900;line-height:1.15;text-shadow:0 2px 0 #2b1405}.mbv-plate.big b{font-size:min(22px,calc((76vw - 30px) / var(--n,1)));color:#ffe169}.mbv-plate i{font-style:normal}.mbv-plate small{display:block;font-size:11px;font-weight:800;color:#ffd58a;white-space:nowrap}
@keyframes mbvPl{from{opacity:0;transform:translateX(var(--fx)) scale(.9)}}
.mbv .msa-bands{top:calc(134px + var(--safe));z-index:7}.mbv .msa-bands .msa-band{font-size:12px;line-height:18px;border:0;background:#3a2010d9;color:#ffe9b8;border-radius:5px;padding:1px 8px}
.mbv-say{position:absolute;left:10px;right:10px;bottom:8px;z-index:8;min-height:36px;display:flex;align-items:center;justify-content:center;border:8px solid;border-image:${msxBoutKit('talk')} 34 fill/11px stretch;color:#3a2010;font-size:14px;line-height:1.35;text-align:center;pointer-events:none}.mbv-say .msa-call{margin:0;padding:0;background:none;color:#a3260c;font-size:inherit;border:0;box-shadow:none;animation:none;white-space:normal!important}.mbv-say span{min-width:0}
.mbv .msa-end{background:linear-gradient(#0009,#0000 60%);padding-top:calc(84px + var(--safe))}.mbv .msa-end .msa-rays{display:none}.mbv-ended .mbv-dist{visibility:hidden}.mbv .msa-end.w b{color:#ffd23f}.mbv .msa-end small{border-radius:6px;background:#3a2010e6;color:#ffe6ac;font-size:13px}
.mbv .msa-end .msa-endgo{bottom:54px;left:0;right:0;margin:0 auto;width:180px;transform:none;border:9px solid;border-image:${msxBoutKit('board')} 40 fill/11px stretch;border-radius:0;background:none;color:#4a2408;min-height:52px}
.mbv-desk{flex:none;padding:6px 8px calc(8px + env(safe-area-inset-bottom,0px));background:#1c120b ${msxBoutKit('desk')} 50% 100%/cover}
.mbv-desk button{font:inherit;color:inherit;margin:0;padding:0;background:none;border:0;min-width:0;cursor:pointer}.mbv-desk button:disabled{cursor:default}
.mbv-desk .no{font-size:12px;opacity:.8}
.mbv-desk.done{filter:brightness(.55) saturate(.7);pointer-events:none}
.mbv .msa-intro{background:linear-gradient(#2b1708d9,#2b170833 40%,#2b170826 75%,#2b170899)}/* 登場は舞台の2体が歩いて入る。小さい絵を重ねない(同じモンスターが2体ずつ見えた) */.mbv .msa-intro :is(.pa,.pb)>:not(.nm){display:none!important}.mbv .msa-intro :is(.pa,.pb){bottom:6%}.mbv .msa-intro .nm{font-size:15px;padding:3px 14px;border-radius:6px;background:#2b1708e6;color:#ffe6ac}.mbv .msa-intro .pa .nm,.mbv .msa-intro .pb .nm{border:1.5px solid #c9963f}/* 今の演出で出る試合: 対面の絵が消えたら(1.2秒)、READY・FIGHT の間は2体が場に立っている */.mbv .msa-stage:has(.msa-intro) .msa-f{animation:mbvIn .25s 1s both}.mbv-main.mbv-intro .mbv-say{opacity:0}.mbv .msa-ko.big{top:auto;bottom:62%}.mbv .msa-critcut{z-index:7}.mbv .msa-hx[data-msb-ko]{z-index:2}/* K.O. の字を、はじける絵より手前に */.mbv .msa-intro .ttl{color:#ffe169;text-shadow:0 3px 0 #7a2506,0 0 4px #2b1708}
.mbv-foe{margin-top:7px;display:grid;grid-template-columns:auto repeat(4,minmax(0,1fr));gap:5px;align-items:center}.mbv-foe .h{font-size:11px;line-height:1.2;color:#ffd9a0}
.mbv-foe button{height:44px;padding:0 2px;border-radius:8px;background:#1a0f08d9;border:1.5px solid #c9963f55;color:#e6d3bb;font-size:12px;line-height:1.25;position:relative}.mbv-foe em{position:absolute;right:-3px;top:-10px;height:16px;padding:0 5px;border-radius:5px;background:#ffe9b8;color:#4a2408;font-size:11px;font-style:normal;line-height:16px;letter-spacing:-.03em}.mbv-foe button:has(em){padding-top:5px}.mbv-foe button>span{display:block}.mbv-foe button b{margin-right:3px;color:#ffb27a}.mbv .mbv-foe .msa-tn{display:block;font-size:12px;line-height:1.1;overflow:hidden}.mbv .mbv-desk .msa-tn:not(.msa-tn-brk){white-space:nowrap}.mbv .mbv-desk .msa-tn:not(.msa-tn-brk) wbr{display:none}
.mbv-foe{--cw:calc(25vw - 21px)}.mbv-desk .mbv-foe button:has(.tn2){line-height:1}.mbv-desk .mbv-foe button:has(.tn2):has(em){padding-top:4px}.mbv-foe .tn2 i{display:block;font-style:normal;white-space:nowrap;line-height:1;font-size:clamp(10px,calc(var(--cw) / var(--n)),12px);letter-spacing:min(0px,calc(var(--cw) / var(--n) - 10px))}
.mbv .mbv-foe .msa-tn-brk .msa-tn-s{white-space:nowrap}.mbv-foe button.now{background:linear-gradient(#8f2a18,#5a140c);border-color:#ff8a5c;color:#fff}.mbv-foe button.now b{color:#ffe169}.mbv-foe[data-msa-danger="3"] button.now{box-shadow:0 0 0 2px #ffe169}
.mbv-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px 6px;margin-top:16px}
.mbv-desk .mbv-cards button{position:relative;height:62px;border:11px solid;border-image:${msxBoutKit('boardoff')} 40 fill/12px stretch;text-align:left;color:#f4eee2}
.mbv-desk .mbv-cards button.now{border-image-source:${msxBoutKit('boardtag')};color:#5a1a04}.mbv-desk .mbv-cards button.adj{border-image-source:${msxBoutKit('board')};color:#4a2408}
.mbv-desk .mbv-cards button:is(.use,.hint){border-radius:11px;box-shadow:0 0 0 2px #ffe169,0 0 10px #ffd35a}
.mbv-cards .d{position:absolute;left:-6px;top:-23px;height:22px;display:flex;align-items:center;gap:6px;padding:0 7px;border-radius:11px;border:2px solid #ffd976;background:#3a2010;color:#ffe9b8;font-size:14px;line-height:1;white-space:nowrap}.mbv-cards .d b{font-weight:900}.mbv-cards .d i{font-style:normal;font-size:11px;color:#a9dcff}.mbv-cards .d i.kb{color:#ffc09a}
.mbv-cards button.at .d{background:#8f2a18;color:#fff}.mbv-cards em{position:absolute;right:-5px;top:-21px;height:18px;padding:0 6px;border-radius:5px;background:#1a0f08d9;color:#ffe9b8;font-size:11px;font-style:normal;line-height:18px}.mbv-cards em.hi{background:#ffe169;color:#5a1a04}
.mbv-cards .msa-tn{display:block;font-size:17px;font-weight:900;line-height:20px;overflow:hidden}
.mbv-cards .s{display:flex;justify-content:space-between;align-items:baseline;gap:4px;margin:0 -2px 0 -1px;font-size:11.5px;line-height:20px;letter-spacing:-.05em;white-space:nowrap}.mbv-desk .hd{font-style:normal;font-size:9px;letter-spacing:0;margin-left:1px;vertical-align:1px}.mbv-desk .hd.up{color:#6fd35c}.mbv-desk .hd.down{color:#ff8a70}.mbv-cards :is(.now,.adj) .hd.up{color:#1f7a1a}.mbv-cards :is(.now,.adj) .hd.down{color:#b3200c}.mbv-cards .s .ht>i:first-child{font-style:normal}.mbv-cards .s .ht b{margin-left:1px;font-size:16px;font-weight:900}.mbv-cards .now .s .ht b{color:#b3200c}.mbv-cards .s .ng{color:#ff9a80}.mbv-cards :is(.now,.adj) .s .ng{color:#b3200c;text-decoration:underline}
.mbv-ops{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin-top:6px}
.mbv-desk .mbv-ops button,.mbv-enter button{height:52px;border:9px solid;border-image:${msxBoutKit('board')} 40 fill/11px stretch;color:#4a2408;font-size:15px;font-weight:900;line-height:1.1;white-space:nowrap}.mbv-ops small,.mbv-enter small{display:block;margin:1px -7px 0;font-size:11px;font-weight:800;letter-spacing:-.04em}
.mbv-desk .mbv-ops button.lg{font-size:13px;letter-spacing:-.05em}.mbv-desk .mbv-ops button.hint{border-image-source:${msxBoutKit('boardtag')};color:#5a1a04}.mbv-ops button:disabled{border-image-source:${msxBoutKit('boardoff')};color:#f4eee2}
.mbv-bar.busy{filter:saturate(.6) brightness(.8)}.mbv-enter p{margin:4px 0 6px}.mbv-enter>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.mbv-tools{display:flex;gap:5px;margin-top:5px}.mbv-desk .mbv-tools button{flex:1 1 0;min-width:40px;height:44px;border:8px solid;border-image:${msxBoutKit('foot')} 40 fill/10px stretch;color:#ffe6ac;font-size:14px;line-height:1.1;white-space:nowrap}.mbv-desk .mbv-tools button:is(.w2,.sw){flex-grow:1.7}.mbv-tools button small{display:block;margin:1px -6px 0;font-size:11px;letter-spacing:-.05em}
.mbv-desk .mbv-tools button.on{border-image-source:${msxBoutKit('boardtag')};color:#6b1504}
.mbv .msa-judge{background:#1c120be6 ${msxBoutKit('desk')} 50% 50%/cover}.mbv .msa-judge-big{color:#ffe169;text-shadow:0 3px 0 #7a2506}.mbv .msa-judge :is(.msa-judge-sub,.msa-judge-head){font-size:12px;color:#ffe0b0}
.mbv :is(.msa-judge-row,.msa-judge-res){border:9px solid;border-image:${msxBoutKit('foot')} 40 fill/11px stretch;border-radius:0;background:none;padding:0 4px}.mbv .msa-judge-row .nm{font-size:12px}.mbv .msa-judge-row .v small{font-size:11px;color:#ffe0b0}.mbv .msa-judge-row .v{color:#e6d3bb}.mbv .msa-judge-row .v.w{color:#ffe169}.mbv .msa-judge-row .r{font-size:11px;border-radius:5px;background:#1a0f08}.mbv .msa-judge-row .r.A{background:#ffd35a;color:#422006}.mbv .msa-judge-row .r.B{background:#8f2a18}
.mbv .msa-judge-res small{font-size:12px;color:#ffe0b0}.mbv .msa-judge-go{border:10px solid;border-image:${msxBoutKit('boardtag')} 40 fill/12px stretch;border-radius:0;background:none;color:#5a1a04;font-size:16px;min-height:52px}
.msa-sh.wood .msa-sh-in{background:#3a2414 ${msxBoutKit('desk')} 50% 0/cover;border:2px solid #ffd976;color:#ffe9d0}.msa-sh.wood .msa-sh-x{border:8px solid;border-image:${msxBoutKit('foot')} 40 fill/10px stretch;border-radius:0;background:none;color:#ffe6ac}
.msa-sh.wood .msa-sh-use{border:11px solid;border-image:${msxBoutKit('board')} 40 fill/12px stretch;border-radius:0;background:none;box-shadow:none;color:#4a2408;padding:0}.msa-sh.wood .msa-sh-use:disabled{opacity:1;border-image-source:${msxBoutKit('boardoff')};color:#f4eee2}.msa-sh.wood .msa-sh-use :is(small,.msa-tn,.msa-tg,.msa-tg-i,.msa-tg-i b){color:inherit}.msa-sh.wood .msa-tg-i{background:#0002}
@media (max-width:359.98px),(max-height:350px){.mbv .mbv-foe .msa-tn{letter-spacing:-.08em;line-height:1}.mbv-foe button{padding:0 1px;line-height:1.15}.mbv-foe button:has(em){padding-top:4px}}
@media (max-width:359.98px){.mbv-cards .s .ht>i:first-child{display:none}.mbv-hud .nm{font-size:13px;padding:0 3px 0 6px}.mbv-hud .nm.ln{font-size:11px}.mbv-desk .mbv-tools button.sw small{font-size:10px;letter-spacing:-.1em}.mbv-hud.B .nm{padding:0 6px 0 3px}.mbv-desk .mbv-tools{gap:3px}.mbv-desk .mbv-tools button:is(.w2,.sw){flex-grow:1.4}.mbv-hud{padding-left:34px}.mbv-hud.B{padding-right:34px}.mbv-hud .fc{width:42px;height:42px;top:9px}.mbv-cards .s{font-size:11px;gap:2px;letter-spacing:-.06em}.mbv-cards .s .ht b{font-size:15px}.mbv-desk .mbv-tools button{font-size:12px;border-width:6px}.mbv-desk .mbv-ops button{font-size:14px;border-width:7px}.mbv-desk .mbv-ops button.lg{font-size:12px}}
.mbv .msa-stage.big .msa-dmg{margin-top:-16px}.mbv .msa-dmg.t4{font-size:42px}.mbv .msa-dmg em{letter-spacing:.12em}
/* 大技の帯(MsaCutin)。毎コマの塗り直し(切り抜き・背景の位置・ぼかしの影・くり抜き・光の筋の回転)をやめ、焼いた面を動かすだけにする(帯の間の計算 755 → 538ms/秒)。白い光は、いつも攻め手の後ろ */
.mbv .msa-cut .cr{width:150%;padding-top:150%;margin:-75% 0 0 -75%;-webkit-mask:none;mask:none;background:radial-gradient(circle,#0b0718 13%,#0b071800 24%),repeating-conic-gradient(from 0deg,#fff0 0 5deg,var(--k1) 5deg 6.5deg,#fff0 6.5deg 11deg);opacity:.5;animation:mbvCutR .16s ease-out both}
.mbv .msa-cut .cb{box-shadow:0 0 0 3px #fff;will-change:transform;animation-name:mbvCutA}.mbv .msa-cut.B .cb{animation-name:mbvCutB}.mbv .msa-cut.band .cb{--sk:-6deg}
.mbv .msa-stage.mbx-on .msa-cut.B .cb{background:radial-gradient(60% 120% at 74% 60%,#fff,var(--k1) 42%,var(--k2))}
.mbv .msa-cut .cl{inset:0 0 0 -20px;will-change:transform;animation-name:mbvCutL}.mbv .msa-cut .ca{will-change:transform,opacity}.mbv .msa-cut .ca :is(img,canvas){filter:none}
@keyframes mbvCutA{0%{transform:skewY(var(--sk,-8deg)) translateX(-100%)}14%,86%{transform:skewY(var(--sk,-8deg))}100%{transform:skewY(var(--sk,-8deg)) translateX(100%)}}
@keyframes mbvCutB{0%{transform:skewY(var(--sk,-8deg)) translateX(100%)}14%,86%{transform:skewY(var(--sk,-8deg))}100%{transform:skewY(var(--sk,-8deg)) translateX(-100%)}}
@keyframes mbvIn{from{opacity:0}}
@keyframes mbvTagOff{to{opacity:0}}
@keyframes mbvCutR{from{opacity:0}}
@keyframes mbvCutL{to{transform:translateX(20px)}}
/* 結果: 実況と「次へ」を、暗くした下の段の上に縦に並べて、勝ったモンスターを隠さない。ほかは、中くらいの高さの縦(iPhone の Safari で上下の帯が出た時・幅320で背の高い画面): 会心の帯を技名の札の下へ */
@media (orientation:portrait) and (max-height:760px){.mbv:has(.mbv-ended) .mbv-desk>:is(.mbv-cards,.mbv-foe,.mbv-foew){visibility:hidden}.mbv-say{border-width:6px;font-size:13px;line-height:1.15}.mbv-ended .mbv-say{position:fixed;left:10px;right:10px;bottom:calc(178px + env(safe-area-inset-bottom,0px))}.mbv .msa-end{padding-top:calc(66px + var(--safe))}.mbv .msa-end>b{font-size:48px}.mbv .msa-end .msa-endgo{position:fixed;bottom:calc(118px + env(safe-area-inset-bottom,0px))}.mbv .mbx-band.low{top:calc(130px + var(--safe))}.mbv-hud.low.crit .msa-gtags{animation:mbvTagOff 1ms var(--hit) both}}
/* 場の低い縦: 技の番は、間合いの石を消し(間合いは相手の札の赤い枠でも分かる)、増減の札は受けた側だけ1列で出し(使ったガッツは技名の札にある)、ダメージの数字をよける */
@media (orientation:portrait) and (max-height:620px){.mbv-hud.low~.mbv-dist{visibility:hidden}.mbv-hud.low .msa-gt{flex:none}.mbv-hud.low .msa-gtags{gap:6px;flex-wrap:nowrap;white-space:nowrap;margin-top:42px}.mbv .msa-bands{top:calc(112px + var(--safe))}
.mbv-plate{top:calc(70px + var(--safe));max-width:calc(100% - 12px);border-width:6px;display:flex;align-items:baseline;gap:6px;white-space:nowrap}.mbv-plate.B{flex-direction:row-reverse}.mbv-plate small{order:1}.mbv-plate small i{display:none}.mbv-plate b,.mbv-plate.big b{font-size:min(16px,calc((100vw - 178px) / var(--n,1)));line-height:20px}
.mbv .mbx-band.low{top:calc(110px + var(--safe))}.mbv-say{left:0;right:0;bottom:0;border-width:6px;font-size:13px;line-height:1.15}
.mbv-hud.low.own .msa-gtags,.mbv .msa-dmg i[data-msa-gd]{display:none}.mbv .msa-stage.big .msa-dmg{top:24%;margin-top:4px}.mbv .msa-stage.big .msa-dmg.t4{font-size:40px;top:2%;margin-top:0}.mbv .msa-dmg.t4 em,.mbv .msa-stage:has(.msa-critcut) .msa-dmg small{display:none}.mbv .msa-critcut{top:calc(108px + var(--safe));height:34px}.mbv .msa-critcut b{font-size:22px}.mbv-desk .mbv-cards button{height:54px;border-width:8px}.mbv-desk .mbv-ops button{height:46px}.mbv-cards{gap:13px 6px}.mbv-foe button{height:40px}}
@media (orientation:landscape) and (max-height:560px){.mbv-foe{--cw:calc(10vw - 14px)}.mbv-plate b{font-size:min(18px,calc((44vw - 30px) / var(--n,1)))}.mbv-plate.big b{font-size:min(22px,calc((44vw - 30px) / var(--n,1)))}.mbv .mbx-band.low{top:calc(128px + var(--safe))}.mbv-hud.low.crit .msa-gtags{animation:mbvTagOff 1ms var(--hit) both}
.mbv .msa-end{padding-top:62px}.mbv .msa-end b{font-size:48px}.mbv .msa-end .msa-endgo{bottom:46px}.mbv{flex-direction:row}.mbv-main{flex:1 1 0;min-height:0}.mbv-desk{flex:0 0 clamp(270px,40.5vw,400px);display:flex;flex-direction:column;justify-content:space-evenly;padding:6px calc(8px + env(safe-area-inset-right,0px)) 6px 8px;overflow:hidden auto}
.mbv-foe .h{display:none}.mbv-foe{grid-template-columns:repeat(4,minmax(0,1fr))}.mbv-bar{display:contents}.mbv-ops,.mbv-tools{margin-top:0}.mbv-cards{margin-top:18px}.mbv-say{font-size:13px;bottom:5px}.mbv-hud.A{left:calc(8px + env(safe-area-inset-left,0px))}
.mbv-cards .s{font-size:11px;gap:2px;letter-spacing:-.05em}.mbv-cards .s .ht>i:first-child{display:none}.mbv-cards .s .ht b{margin-left:0;font-size:16px}}
@media (orientation:landscape) and (max-height:350px){.mbv-foe{--cw:calc(12.7vw - 13px)}.mbv-desk .mbv-foe button:has(.tn2):has(em){padding-top:1px;line-height:.95}.mbv-foe .tn2 i{line-height:.95}.mbv .msa-cut .ct{zoom:.76}.mbv .mbx-band.low{top:calc(122px + var(--safe))}.mbv .msa-critcut{top:calc(120px + var(--safe));height:34px}.mbv .msa-critcut b{font-size:20px}.mbv-ended .mbv-say{visibility:hidden}.mbv .msa-end .msa-endgo{bottom:4px;min-height:44px}.mbv-hud.low~.mbv-dist{visibility:hidden}.mbv-say{font-size:12px;line-height:1.2;left:4px;right:4px}.mbv-desk{flex-basis:51vw}.mbv-cards .s .ht b{font-size:14px}.mbv-desk .mbv-cards .s{font-size:10.5px;gap:1px;margin:0 -3px 0 -2px}.mbv-cards .hd{font-size:9px;margin-left:0}.mbv-tools{gap:3px}.mbv-desk .mbv-tools button:is(.w2,.sw){flex-grow:1.3}.mbv-desk .mbv-cards button{height:50px;border-width:7px}.mbv-cards .msa-tn{font-size:14px;line-height:17px}.mbv-cards .s{line-height:18px}.mbv-foe button{height:38px;line-height:1.15}.mbv-desk .mbv-ops button{height:42px;font-size:12px;border-width:6px}.mbv-desk .mbv-ops button.lg{font-size:11px;letter-spacing:-.08em}.mbv-ops small{font-size:10.5px}.mbv-desk .mbv-tools button{height:40px;font-size:12px;border-width:6px}.mbv-round{transform:scale(.85);transform-origin:50% 0}.mbv-hud .nm,.mbv-hud.B .nm{font-size:12px;padding:0 1px;letter-spacing:-.05em}.mbv-hud{padding-left:34px}.mbv-hud.B{padding:0 34px 0 0}.mbv-hud .fc{width:42px;height:42px;top:9px}.mbv-desk .mbv-tools button small{font-size:10px;letter-spacing:-.12em;margin:1px -6px 0}.mbv-plate b,.mbv-plate.big b{font-size:min(15px,calc((37vw - 26px) / var(--n,1)))}}

/* 盤の内側が基準。技と命中・消費・威力の中心をそろえる */
.mbv .mbv-desk :is(.mbv-ops,.mbv-tools,.mbv-cards,.mbv-foe) button{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding-inline:0;min-width:0}
.mbv .mbv-desk :is(.mbv-tools,.mbv-ops) button small{margin:2px 0 0;white-space:nowrap}
.mbv .mbv-desk .mbv-tools button.sw small{font-size:10px;letter-spacing:-.05em}
.mbv .mbv-desk .mbv-cards .s{margin:0;width:100%;justify-content:space-evenly;gap:2px;font-size:11px}
.mbv .mbv-desk .mbv-cards .s .ht b{font-size:14px}
.mbv .mbv-desk .msa-tn{width:100%;text-align:center}
.mbv .mbv-desk .mbv-foe button>span:first-of-type{display:flex;align-items:baseline;justify-content:center;white-space:nowrap}
.mbv .mbv-desk .hd{display:inline;position:static;height:auto;line-height:1;font-size:10px}
.mbv .mbv-round small{font-size:10px}
.mbv .msa-spot.on{--ring:#ffdf68;border:2px solid var(--ring);box-shadow:0 0 4px var(--ring),inset 0 0 6px var(--ring);background:radial-gradient(ellipse,#27161b66 28%,transparent 56%,#fff3)}
.mbv .msa-spot.on.lb{--ring:#ff8763}
.mbv .msa-spot.on::before{content:"";position:absolute;inset:2px 8px;border:1px dashed var(--ring);border-radius:50%}
.mbv .mbv-hud.low.own .msa-gtags{display:none}
.mbv .mbv-hud:not(.low) .msa-gtags,.mbv .mbv-hud.low.foe .msa-gtags{margin-top:1px}
.mbv .mbv-hud .msa-gtags{flex-direction:column;flex-wrap:nowrap;gap:2px;align-items:flex-start}.mbv .mbv-hud.B .msa-gtags{align-items:flex-end}/* 2つ出る時は縦に。横に並べると、後ろの物が前の物に重なる */
.mbv .mbv-hud .msa-gt{border:1px solid #ffd481;border-radius:0 0 6px 6px;box-shadow:0 2px 3px #210d0b66}
.mbv .mbv-say:has(.mbv-impact){background:linear-gradient(90deg,#311426f5,#472520,#311426f5);border:1px solid #f2cb7b;border-radius:8px;color:#fff3cf;box-shadow:0 2px 4px #23080880}
.mbv-impact{display:flex;align-items:center;justify-content:center;gap:6px;padding:2px 4px;line-height:1.15}
.mbv-impact strong{color:#ffdf70;font-size:16px;font-weight:900}
.mbv-impact span{font-size:11px}
.mbv .mbx-num{filter:drop-shadow(0 3px 2px #200b19aa)}
@media(max-width:359px),(orientation:landscape) and (max-width:740px){
.mbv .mbv-cards .msa-tn{flex:none;min-height:20px;line-height:20px;font-size:16px}.mbv-hud .msa-g.gt>b{inset:0 3px;font-size:11px;letter-spacing:-.05em}.mbv-hud.B .msa-g.gt>b{inset:0 3px}
.mbv .mbv-desk .mbv-cards .s,.mbv .mbv-desk :is(.mbv-tools,.mbv-ops) button small{font-size:10px;letter-spacing:-.06em}
.mbv .mbv-desk .mbv-cards .s .ht>i:first-child{display:none}
.mbv .mbv-desk .mbv-cards .s .ht b{font-size:13px}
.mbv .mbv-desk .mbv-foe button>span:first-of-type{font-size:11px}
}
/* 背の低い縦: 技の名前の板が広いので、出ている間は増減の小さい札を重ねない(ガッツの数字は上の帯で見える) */
@media (orientation:portrait) and (max-height:620px),(orientation:landscape) and (max-height:350px){.mbv .mbv-hud.low.low .msa-gtags{display:none}}
`;
