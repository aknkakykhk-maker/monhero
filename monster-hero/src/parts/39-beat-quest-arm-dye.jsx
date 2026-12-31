// ── ビートクエスト: 武器に名前を付ける・武器を染める(社長 r1226-619・620「刻印とか強化でオリジナル武器が作れると思うから」) ──
// 見た目だけ。戦いの計算・点には触れない。元の絵は描き直さず、色だけを画素ごとに替える
// 保存: 武器の1本(mh_beat_quest_open_weapons_v3)に項目 nick(名前)・dye([本体の色id, 飾りの色id])を足すだけ。色idはマスモンの染色と同じ(濃さの @60・カスタム色も)
// 分け方: 絵の中の色を2つの組に分ける(広い方 = 本体・狭い方 = 飾り)。絵ごとの表は持たないので、武器を足しても何もしなくてよい
const BEAT_QUEST_ARM_DYE_PARTS = Object.freeze(['本体', '飾り']);
const beatQuestArmDyeOf = (w) => { const d = w && Array.isArray(w.dye) ? BEAT_QUEST_ARM_DYE_PARTS.map((_, i) => (typeof w.dye[i] === 'string' && _resolveColorTarget(w.dye[i]) ? w.dye[i] : null)) : []; return d.some(Boolean) ? d : null; };
const beatQuestArmRecolor = (im, colors) => {
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), a = d.data, N = W * H, U = new Float32Array(N), V = new Float32Array(N), bins = new Map(), hyp = Math.hypot;
  // 1画素の色を、色みの面の点にする。赤と金を見分けられるように、暖かい色の間を広く取る。暗い所・灰色は真ん中へ寄せる
  for (let i = 0; i < N; i++) {
    const o = i * 4; if (a[o + 3] < 20) continue;
    const r = a[o] / 255, g = a[o + 1] / 255, b = a[o + 2] / 255, mx = Math.max(r, g, b), k = mx - Math.min(r, g, b), h = k ? (mx === r ? ((g - b) / k + 6) % 6 : mx === g ? (b - r) / k + 2 : (r - g) / k + 4) : 0;
    const t = (h < 1 ? h * 2 : h < 5.5 ? 2 + (h - 1) * 0.8 : 5.6 + (h - 5.5) * 0.8) * Math.PI / 3, q = Math.min(1, (mx ? k / mx : 0) / 0.42) * Math.min(1, mx * 2.2);
    U[i] = q * Math.cos(t); V[i] = q * Math.sin(t);
    const w = (a[o + 3] / 255) * Math.min(1, mx * mx * 2), key = Math.round((U[i] + 1) * 14) * 64 + Math.round((V[i] + 1) * 14), e = bins.get(key) || [0, 0, 0];
    e[0] += U[i] * w; e[1] += V[i] * w; e[2] += w; bins.set(key, e);
  }
  const P = [...bins.values()].filter((e) => e[2] > 0).map((e) => [e[0] / e[2], e[1] / e[2], e[2]]), mean = (l) => { let u = 0, v = 0, w = 0; for (const p of l) { u += p[0] * p[2]; v += p[1] * p[2]; w += p[2]; } return [u / w, v / w, w]; };
  if (!P.length) return c;
  // 真ん中から遠い色をいくつか種にして、いちばんはっきり分かれる組を選ぶ
  const m = mean(P), seeds = []; let A = m, B = m, top = -1;
  for (const p of P.filter((e) => e[2] > m[2] * 0.004).sort((p, q) => hyp(q[0] - m[0], q[1] - m[1]) - hyp(p[0] - m[0], p[1] - m[1]))) if (seeds.length < 6 && seeds.every((q) => hyp(p[0] - q[0], p[1] - q[1]) > 0.3)) seeds.push(p);
  for (const s of seeds) {
    let u = m, v = s;
    for (let n = 0; n < 14; n++) { const l = [[], []]; for (const p of P) l[hyp(p[0] - u[0], p[1] - u[1]) <= hyp(p[0] - v[0], p[1] - v[1]) ? 0 : 1].push(p); if (!l[0].length || !l[1].length) break; u = mean(l[0]); v = mean(l[1]); }
    const part = Math.min(u[2], v[2]) / m[2], score = hyp(u[0] - v[0], u[1] - v[1]) ** 2 * Math.min(part, 0.08) ** 0.35; if (part > 0.01 && score > top) { top = score; A = u; B = v; }
  }
  if (B[2] > A[2]) [A, B] = [B, A];
  const T = colors.map((id) => { const t = id && _resolveColorTarget(id); return t ? { rgb: _hsvToRgb(t.h, t.s, 1).map((n) => n / 255), mid: 1 - 0.38 * Math.min(1, t.s / 0.5), lo: t.vMin * 0.45, hi: t.vMax < 0.5 ? t.vMax * 1.3 : t.vMax, k: colorAlphaOf(id) / 100 } : null; });
  // どちらの組か(0 = 本体・1 = 飾り)。ふちの線に点々が残らないように、まわりの画素とならす
  let M = new Float32Array(N); for (let i = 0; i < N; i++) if (a[i * 4 + 3] >= 8) { const da = hyp(U[i] - A[0], V[i] - A[1]), db = hyp(U[i] - B[0], V[i] - B[1]); M[i] = Math.max(0, Math.min(1, (da / (da + db + 1e-6) - 0.54) / 0.14)) * Math.max(0, Math.min(1, (Math.max(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]) / 255 - 0.14) / 0.2)); }
  for (let n = 0; n < 2; n++) { const L = new Float32Array(N); for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) { const i = y * W + k; if (a[i * 4 + 3] < 8) continue; let s = 0, t = 0; for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++) for (let u = Math.max(0, k - 1); u <= Math.min(W - 1, k + 1); u++) { const j = v * W + u, p = a[j * 4 + 3] < 8 ? 0 : 0.15 + Math.max(a[j * 4], a[j * 4 + 1], a[j * 4 + 2]) / 255; s += M[j] * p; t += p; } L[i] = t ? s / t : 0; } M = L; }
  for (let i = 0; i < N; i++) {
    const o = i * 4; if (a[o + 3] < 8) continue;
    const q = Math.max(0, Math.min(1, (M[i] - 0.3) / 0.4)), w = q * q * (3 - 2 * q), src = [a[o] / 255, a[o + 1] / 255, a[o + 2] / 255];
    const l = Math.min(1, ((0.299 * src[0] + 0.587 * src[1] + 0.114 * src[2]) * 0.6 + Math.max(...src) * 0.4) * 1.04), out = src.slice();
    [1 - w, w].forEach((part, j) => { const t = T[j]; if (!t || part <= 0) return; const v = Math.min(1, t.lo * Math.min(1, l / 0.15) + l * (t.hi - t.lo)); for (let n = 0; n < 3; n++) { const s = v < t.mid ? t.rgb[n] * (v / t.mid) : t.rgb[n] + (1 - t.rgb[n]) * ((v - t.mid) / Math.max(0.01, 1 - t.mid)); out[n] += (s - src[n]) * part * t.k; } });
    for (let n = 0; n < 3; n++) a[o + n] = Math.round(Math.max(0, Math.min(1, out[n])) * 255);
  }
  x.putImageData(d, 0, 0); return c;
};
// オリジナル武器(名前か色を変えた物)の印。「銘」の判子と金の枠・刻印の数「◆2」(社長 r1226-621「ひとめでわかるように」)
const beatQuestArmCustom = (w) => !!w && (!!(typeof w.nick === 'string' && beatQuestLookName(w.nick)) || !!beatQuestArmDyeOf(w));
const BeatQuestArmMarks = ({ w }) => { const n = beatQuestAiOn() ? beatQuestArmInscOf(w).length : 0; return <>{beatQuestArmCustom(w) ? <i className="mei" data-beat-quest-arm-custom>銘</i> : null}{n ? <i className="dia num" data-beat-quest-arm-insc-n={n}>◆{n}</i> : null}</>; };
const BQAD_MARK_CSS = `i.mei{position:absolute;z-index:3;width:18px;height:18px;display:grid;place-items:center;font:900 11px/1 serif;font-style:normal;color:#ffe9c4;background:#a8231b;border:1px solid #f4c65c;border-radius:3px;transform:rotate(-6deg)}i.dia{position:absolute;z-index:3;padding:0 4px;font:900 10px/15px sans-serif;font-style:normal;color:#a9e6ff;background:#000c;border-radius:7px}
.mhqg-tile.wpn.bag i.mei{left:3px;top:22px}.mhqg-tile.wpn.bag i.dia{right:3px;top:22px}.mhqg-tile.wpn.bag .lk{bottom:auto;top:4px}.mhqg-tile.wpn.bag.cus{box-shadow:inset 0 0 0 2px #ffd25e,inset 0 0 0 3px #4d310d}
.bqgb-g .tl i.mei{left:4px;bottom:4px}.bqgb-g .tl i.dia{right:4px;bottom:4px}.bqgb-c>.ic i.mei{left:1px;bottom:1px}`;
// 染めた絵の控え。絵の住所は「元の住所#dye=色|色」。url() は、できていれば染めた絵、まだなら元の絵を返して裏で作り、できたら画面へ知らせる
const BEAT_QUEST_ARM_DYE = (() => {
  const done = new Map(), work = new Map(), listeners = new Set(), split = (art) => { const at = String(art).indexOf('#dye='); return at < 0 ? [art, null] : [art.slice(0, at), art.slice(at + 5).split('|').map((c) => c || null)]; };
  const bake = (art) => {
    if (done.has(art)) return Promise.resolve(done.get(art)); if (work.has(art)) return work.get(art);
    const [src, colors] = split(art), p = msxFxLoadImg(src).then((im) => (im ? new Promise((ok) => beatQuestArmRecolor(im, colors).toBlob((b) => ok(b ? URL.createObjectURL(b) : src), 'image/png')) : null)).catch(() => null).then((url) => {
      work.delete(art); if (!url) return src; done.set(art, url);
      while (done.size > 120) { const [k, v] = done.entries().next().value; done.delete(k); if (v.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(v), 60000); }
      listeners.forEach((f) => f()); return url;
    });
    work.set(art, p); return p;
  };
  return {
    art: (src, w) => { const d = src && beatQuestArmDyeOf(w); return d ? `${src}#dye=${d.map((c) => c || '').join('|')}` : src; },
    url: (art) => { if (!split(art)[1]) return art; if (done.has(art)) return done.get(art); void bake(art); return split(art)[0]; },
    load: (art) => (split(art)[1] ? bake(art) : Promise.resolve(art)),
    subscribe: (f) => { listeners.add(f); return () => listeners.delete(f); },
  };
})();

// 「遊び方」の見本: 刻印の数 / 元の色 → 染めた色
const BeatQuestArmSample = ({ kind }) => {
  const [, set] = React.useState(0); React.useEffect(() => BEAT_QUEST_ARM_DYE.subscribe(() => set((n) => n + 1)), []);
  const w = { form: 'sword', rarity: 'R', tier: 3 }, pic = (x, mark) => <span style={{ position: 'relative', display: 'inline-block', width: 68, height: 68 }}><img src={bqgWeaponArt(x)} alt="" draggable={false} style={{ width: 68, height: 68, objectFit: 'contain' }} />{mark}</span>;
  return <div className="row"><ViewCss>{BQAD_MARK_CSS}</ViewCss>{kind === 'insc' ? pic(w, <i className="dia num" style={{ right: -8, top: 0, fontSize: 14, lineHeight: '20px' }}>◆2</i>) : <>{pic(w)}<i>▶</i>{pic({ ...w, dye: ['sky', 'pink'] }, <i className="mei" style={{ left: 0, top: 0 }}>銘</i>)}</>}</div>;
};
// ── 保存 ── 名前か色を付けた武器には鍵もかける(まとめて分解で失くさないように)
const beatQuestArmSetLook = (uid, patch) => BEAT_QUEST_STORE.update((s) => {
  if (!s.armOk || !s.arms.items.some((w) => w.uid === uid)) return null;
  return { arms: { ...s.arms, items: s.arms.items.map((w) => {
    if (w.uid !== uid) return w; const x = { ...w };
    if ('nick' in patch) { const n = beatQuestLookName(patch.nick); if (n && n !== beatQuestArmBaseName(w)) x.nick = n; else delete x.nick; }
    if ('dye' in patch) { const d = beatQuestArmDyeOf({ dye: patch.dye }); if (d) x.dye = d; else delete x.dye; }
    if ((x.nick && x.nick !== w.nick) || (x.dye && x.dye !== w.dye)) x.lock = true;
    return x;
  }) } };
});

// ── 画面 ── 形はモンスターの名前・染色(39-beat-quest-starter.jsx の BeatQuestLookFlow)と同じ
const BQAD_CSS = `.mhbql-dye.arm [data-dye-stage] img{max-width:100%;max-height:100%;width:auto;height:100%;object-fit:contain;filter:drop-shadow(0 5px 6px #0007)}.mhbql.arm .art{object-fit:contain}`;
const BeatQuestArmLook = ({ w, mode, onEnd }) => {
  const base = beatQuestArmBaseName(w), src = beatQuestArmPlainArt(w);
  const [name, setName] = React.useState(w.nick || base), [colors, setColors] = React.useState(() => beatQuestArmDyeOf(w) || [null, null]), [custom, setCustom] = React.useState(null), [busy, setBusy] = React.useState(false), [bad, setBad] = React.useState(false), [shown, setShown] = React.useState(() => bqgWeaponArt(w));
  const art = BEAT_QUEST_ARM_DYE.art(src, { dye: colors });
  React.useEffect(() => { let on = true; BEAT_QUEST_ARM_DYE.load(art).then((u) => { if (on) setShown(u); }); return () => { on = false; }; }, [art]);
  const save = async (patch) => { if (busy) return; setBusy(true); const ok = await beatQuestArmSetLook(w.uid, patch).catch(() => false); setBusy(false); if (ok) onEnd(); else setBad(true); };
  const warn = bad ? <p className="note" role="alert">保存できませんでした。もう一度お試しください。</p> : null;
  if (mode === 'name') return (<div data-beat-quest-arm-look="name" className="mhbql arm" role="dialog" aria-modal="true" aria-label="武器の名前"><ViewCss>{BEAT_QUEST_LOOK_CSS + BQAD_CSS}</ViewCss>
    <div className="box"><h2>武器の名前</h2><img className="art" src={shown} alt="" draggable={false} />
      <input data-beat-quest-arm-nick type="text" value={name} maxLength={BEAT_QUEST_NAME_MAX} aria-label="武器の名前" placeholder={base} onChange={(e) => setName(e.target.value.slice(0, BEAT_QUEST_NAME_MAX))} />
      <span className="cnt">{String(name || '').length} / {BEAT_QUEST_NAME_MAX}文字</span>
      {warn || <p className="note">{[`空にすると「${base}」に戻る`, '変更すると鍵がかかる'].map((t) => <span key={t} style={{ display: 'inline-block', margin: '0 5px' }}>{t}</span>)}</p>}
      <div className="row"><button type="button" className="mhbql-skip" onClick={onEnd}>キャンセル</button><PlateButton data-beat-quest-arm-look-ok disabled={busy} onClick={() => void save({ nick: name })}>決定</PlateButton></div>
    </div></div>);
  return (<><ViewCss>{BEAT_QUEST_LOOK_CSS + BQAD_CSS}</ViewCss><div className="mhbql-dye arm">
    <DyeTabbedSheet plainTitle baseId="" src={src} name={beatQuestArmItemName(w)} colors={colors} title="武器の染色" aria-label="武器の染色" parts={BEAT_QUEST_ARM_DYE_PARTS} stage={<img data-beat-quest-arm-dye-now src={shown} alt="" draggable={false} />}
      onChange={(i, c) => setColors((l) => l.map((x, k) => (k === i ? c : x)))}
      onCustom={(i) => { const p = _parseCustomColorId(colors[i]); setCustom({ i, h: p ? p.h : 210, s: p ? p.s : 0.7, v: p ? p.v : 0.7 }); }}
      note={warn} footer={<div data-beat-quest-arm-look="dye" className="mhbql-dye-ft"><button type="button" className="mhbql-skip" onClick={onEnd}>キャンセル</button><PlateButton data-beat-quest-arm-look-ok disabled={busy} onClick={() => void save({ dye: colors })}>決定</PlateButton></div>} /></div>
    {custom ? <div data-beat-quest-look-custom className="fixed inset-0 flex items-center justify-center p-4" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.94)', zIndex: 32000 }}><div className="mhbql-custom-sheet p-4 w-full max-w-xs max-h-full overflow-y-auto mh-scroll flex flex-col gap-2"><h3 className="text-sm font-black">カスタムカラー</h3>
      <CustomColorPicker h={custom.h} s={custom.s} v={custom.v} onChange={(h, s, v) => setCustom((p) => (p ? { ...p, h, s, v } : p))} />
      <div className="mhbql-custom-acts flex gap-2 mt-1 shrink-0"><button type="button" onClick={() => setCustom(null)}>キャンセル</button><button type="button" onClick={() => { setColors((l) => l.map((x, k) => (k === custom.i ? withColorAlpha(_encodeCustomColorId(custom.h, custom.s, custom.v), colorAlphaOf(x)) : x))); setCustom(null); }}>この色に決定</button></div></div></div> : null}</>);
};
