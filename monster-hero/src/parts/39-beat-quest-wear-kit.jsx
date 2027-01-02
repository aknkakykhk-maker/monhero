// ── ビートクエスト: 装備の見た目を、本当の装備・表示の入切・戦いと装備の画面へつなぐ(描き方は 39-beat-quest-wear.jsx) ──
// 見た目だけ。強さ・効果・持ち物は変えない。印 BEAT_QUEST_WEAR_ON が切の間は、本体の差し込み口(BEAT_QUEST_WEAR_IN)へ何も入れない
// 部位は「付ける枠」ではなく「見える所」で分ける(胸の枠の仮面は頭・お守りの枠の花は頭)
const BEAT_QUEST_WEAR_PARTS = Object.freeze([['head', '頭'], ['body', '体'], ['arm', '腕'], ['hang', '下げ物']]);
const BEAT_QUEST_WEAR_HEAD = new Set(['chest-mask', 'charm-flower', 'charm-feathercharm', 'inst-feather', 'kiki-ribbon']);
const beatQuestWearPart = (name) => (BEAT_QUEST_WEAR_HEAD.has(name) ? 'head' : name.startsWith('chest-') ? 'body' : name.startsWith('arm-') ? 'arm' : 'hang');

// ── 部位ごとの表示(社長「部位ごとのオンオフ機能も忘れずに」)。武器の表示(mh_beat_quest_wield_see_v1)は読まない・書かない ──
//   保存は新しいキー { v:1, all: [全員に見せない部位], off: { 隊員のキー: [見せない部位] } }。無い・壊れている時は、全部見せる。知らない項目・部位は消さずに書き戻す
const BEAT_QUEST_WEAR_SEE_KEY = 'mh_beat_quest_wear_see_v1';
const beatQuestWearSeeList = (v) => (Array.isArray(v) ? [...new Set(v.filter((k) => typeof k === 'string' && k))] : []);
const beatQuestWearSeeOf = (raw) => ({ all: beatQuestWearSeeList(raw && raw.all), off: raw && raw.off && typeof raw.off === 'object' && !Array.isArray(raw.off) ? Object.fromEntries(Object.entries(raw.off).map(([k, v]) => [k, beatQuestWearSeeList(v)]).filter(([, v]) => v.length)) : {} });
const BEAT_QUEST_WEAR_SEE = { v: null, raw: {} };
const beatQuestWearSee = () => {
  if (!BEAT_QUEST_WEAR_SEE.v) { let raw = null; try { raw = JSON.parse(window.localStorage.getItem(BEAT_QUEST_WEAR_SEE_KEY)); } catch (_) { raw = null; } BEAT_QUEST_WEAR_SEE.raw = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}; BEAT_QUEST_WEAR_SEE.v = beatQuestWearSeeOf(raw); }
  return BEAT_QUEST_WEAR_SEE.v;
};
const beatQuestWearSeePut = (next) => {
  beatQuestWearSee(); const v = BEAT_QUEST_WEAR_SEE.v = beatQuestWearSeeOf(next); BEAT_QUEST_WEAR_SEE.raw = { ...BEAT_QUEST_WEAR_SEE.raw, v: 1, ...v };
  void Promise.resolve(storeSet(BEAT_QUEST_WEAR_SEE_KEY, BEAT_QUEST_WEAR_SEE.raw, false)).catch(() => false);
  const w = { ...beatQuestWieldSee() }; BEAT_QUEST_WIELD_SEE.subs.forEach((f) => f(w)); // 出ている絵は「武器を見せる」と同じ合図で描き直す(中身は同じ物の写し)
};
const beatQuestWearSeeTurn = (list, part, on) => (on ? list.filter((k) => k !== part) : [...list, part]);
const beatQuestWearSeeAll = (part, on) => { const v = beatQuestWearSee(); beatQuestWearSeePut({ ...v, all: beatQuestWearSeeTurn(v.all, part, on) }); };
const beatQuestWearSeeOne = (key, part, on) => { const v = beatQuestWearSee(); beatQuestWearSeePut({ ...v, off: { ...v.off, [key]: beatQuestWearSeeTurn(v.off[key] || [], part, on) } }); };
const beatQuestWearShown = (key, part) => { const v = beatQuestWearSee(); return !v.all.includes(part) && !((Object.hasOwn(v.off, key) && v.off[key]) || []).includes(part); };
// 「装備の表示」の窓の中身。上にいまの姿、下に部位ごとのランプ(左がこの1体・右が全員)。全員が消えている間は、1体のランプは押せない(選びは残る)
const BeatQuestWearPanel = ({ m, name, equip }) => {
  const w = useBeatQuestWieldSee(), v = beatQuestWearSee(), key = beatQuestMemberKey(m), off = (Object.hasOwn(v.off, key) && v.off[key]) || [];
  const rows = [['weapon', '武器', !w.off.includes(key), w.all, (on) => beatQuestWieldSeeOne(key, on), beatQuestWieldSeeAll],
    ...BEAT_QUEST_WEAR_PARTS.map(([p, label]) => [p, label, !off.includes(p), !v.all.includes(p), (on) => beatQuestWearSeeOne(key, p, on), (on) => beatQuestWearSeeAll(p, on)])];
  return (<div className="bqw-see" data-beat-quest-wear-panel><ViewCss>{BEAT_QUEST_WEAR_CSS}</ViewCss>
    <div className="pic"><img className="bg" src={BEAT_QUEST_STATUS_BG} alt="" draggable={false} /><div className="mon" data-bq-room="one"><BeatQuestBody m={m} wear={equip} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /></div></div>
    <div className="sw"><b {...beatQuestNmFit(name)}>{name}</b><b>まとめて</b>
      {rows.map(([id, label, one, all, setOne, setAll]) => <div key={id} className="row" role="group" aria-label={`${label}を見せる`} data-beat-quest-wear-see={id}>
        <LampToggle data-beat-quest-wear-see-one on={one} disabled={!all} onChange={setOne} label={label} /><LampToggle data-beat-quest-wear-see-all on={all} onChange={setAll} label="全員" /></div>)}</div></div>);
};
const BEAT_QUEST_WEAR_CSS = `
.bqw-see{display:grid;gap:8px}.bqw-see .pic{position:relative;height:clamp(130px,26vh,210px);overflow:hidden;border:1px solid #826441}.bqw-see .pic .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 78%}
.bqw-see .mon{position:absolute;inset:8px 8px 6px}.bqw-see .mon img{display:block;width:100%;height:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 5px 3px #1a0d0699)}
.bqw-see .sw{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.72fr);gap:6px 8px;align-content:start}.bqw-see .sw>b{min-width:0;font-size:13px;line-height:18px;font-weight:900;color:#fff3cf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqw-see .row{display:contents}.bqw-see .row .mhg-tag{width:100%;min-height:44px;margin:0}
@media (max-height:620px){.bqw-see{gap:4px}.bqw-see .pic{height:104px}.bqw-see .mon{inset:8px 8px 4px}.bqw-see .sw{gap:3px 6px}.bqw-see .sw>b{line-height:15px}}
@media (orientation:landscape) and (max-height:480px){.bqw-see{gap:8px;grid-template-columns:minmax(0,.8fr) minmax(0,1fr)}.bqw-see .pic{height:auto;min-height:150px}.bqw-see .mon{inset:30px 8px 6px}.bqw-see .sw{gap:2px 6px}}`;

// ── いま付けている物 ──
// 隊員 key の防具とアクセを、見た目の [名前, 位] で返す。絵の無い物(ダンジョンの装備など)は入らない。同じ絵が2つなら1つだけ
// 1品の見た目の [名前, 位]。姿に出ない品は null。ききのリボンだけは、絵の置き場所が別(images/accessory・位は10まで)
const beatQuestWearNameOf = (it) => {
  if (it && /^kiki_ribbon_[nurl]$/.test(it.base)) { const r = it.from === 'dungeon' ? 'nurl'.indexOf(it.base.slice(-1)) + 1 /* ダンジョンの品は、レア度ごとの絵で決まる */ : Math.min(10, beatQuestGearArtRankOf(it) || 1); return ['kiki-ribbon', r <= 4 ? 'NURL'[r - 1] : `t${String(r).padStart(2, '0')}`]; }
  const a = it && /\/([a-z]+-[a-z]+)-(\w+)\.webp$/.exec(beatQuestArmorArtOf(it)); return a && BEAT_QUEST_WEAR_GEAR[a[1]] && BEAT_QUEST_WEAR_GEAR[a[1]][a[2]] ? [a[1], a[2]] : null;
};
const beatQuestWearArtSrc = (name, rank) => `images/${name === 'kiki-ribbon' ? 'accessory' : 'beat-quest-armor'}/${name}-${rank}.webp`;
const beatQuestWearItems = (equip, key) => {
  const bag = (equip && ((equip.common && equip.common.gear) || equip.gear)) || {}, by = new Map((Array.isArray(bag.items) ? bag.items : []).map((it) => [it.uid, it]));
  const row = equip && equip.storyEquip && equip.storyEquip.members && equip.storyEquip.members[key], old = (equip && ((equip.common && equip.common.loadout && equip.common.loadout.quest && equip.common.loadout.quest[key]) || (equip.loadout && equip.loadout[key]))) || {};
  const out = new Map();
  for (const uid of equip && equip.storyEquip ? [row && row.armor, ...((row && row.acc) || [])] : [old.chest, old.arm, old.charm, old.inst]) {
    const a = uid && by.has(uid) ? beatQuestWearNameOf(by.get(uid)) : null; if (a && !out.has(a[0])) out.set(...a);
  }
  return [...out];
};
const beatQuestWearBegin = (m, equip, key) => { const L = Object.hasOwn(BEAT_QUEST_WEAR_KIDS, m.sp) ? beatQuestWearItems(equip, key) : []; if (L.length) m.worn = L; else delete m.worn; };
// いま見せる装備 w。見せる物が無ければ null。同じ組み合わせは同じ w を返す(絵も1度だけ読む)
const BEAT_QUEST_WEAR_SETS = new Map();
const beatQuestWearOf = (m) => {
  if (!m || !Array.isArray(m.worn) || !Object.hasOwn(BEAT_QUEST_WEAR_KIDS, m.sp)) return null;
  const at = beatQuestMemberKey(m), L = m.worn.filter(([n]) => { const p = beatQuestWearPart(n); return (m.tryOn && m.tryOn.includes(p)) || beatQuestWearShown(at, p); }) /* tryOn … 替える画面で試している部位(39-beat-quest-gear-mirror.jsx) */; if (!L.length) return null;
  const id = `${m.sp}=${L.map((q) => q.join(':')).join('+')}`, C = BEAT_QUEST_WEAR_SETS; let w = C.get(id);
  if (w) C.delete(id); else w = { id, key: beatQuestWearKeyOf(id), sp: m.sp, ranks: Object.fromEntries(L), gear: null, base: null, job: null };
  beatQuestWearAgain(w); C.set(id, w); while (C.size > 12) C.delete(C.keys().next().value); return w;
};
// 絵を読み、曲げる計算を1枚ずつ済ませる。読めない絵は、その装備だけ出さない
//   読めない絵があった時は LACK に覚え、次に開いた時(4秒より後)に読み直す。読めた物が増えたら名札 w.key を替えるので、足りないまま焼いた絵の控え(着せた形・面へ置く絵・出来上がりの絵)は、どれも使われなくなる
const BEAT_QUEST_WEAR_LACK = new Map(); // 装備の組 id → { n 読み直して替わった回数, got 読めた数(全部読めたら null・重ねるのに失敗したら -1), at 最後に読んだ時刻 }
const beatQuestWearKeyOf = (id) => { const q = BEAT_QUEST_WEAR_LACK.get(id); return q && q.n ? `${id}#${q.n}` : id; };
const beatQuestWearLoad = async (w) => {
  const names = Object.keys(w.ranks), [base, ...ims] = await Promise.all([msxFxLoadImg(msaStandSrc(w.sp)), ...names.map((n) => msxFxLoadImg(beatQuestWearArtSrc(n, w.ranks[n])))]);
  const gear = Object.fromEntries(names.map((n, i) => [n, ims[i]]).filter(([, im]) => im)), have = base ? Object.keys(gear) : [], got = have.length === names.length ? null : have.length, was = BEAT_QUEST_WEAR_LACK.get(w.id);
  if (have.length) await beatQuestWearBakeAhead(w.sp, base, gear, w.ranks);
  const fresh = !!was && was.got !== null && have.length > was.got; // 前は足りなかった
  if (was || got !== null) BEAT_QUEST_WEAR_LACK.set(w.id, { n: (was ? was.n : 0) + (fresh ? 1 : 0), got: was && was.got !== null && got !== null ? Math.max(was.got, got) : got, at: Date.now() });
  w.key = beatQuestWearKeyOf(w.id); if (!have.length) return false;
  if (fresh || !w.gear) { w.base = base; w.gear = gear; w.dressed = w.after = w.forms = null; void beatQuestWearAfter(w, beatQuestWearAfterSrc(w.sp)); if (BEAT_QUEST_WEAR_KIDS[w.sp].arm.one) await beatQuestWearDressed(w); /* しっぽの絵へ焼く分は、先に要る */ }
  return fresh;
};
const beatQuestWearReady = (w) => (w.job ||= beatQuestWearLoad(w).then(() => { if (!w.gear) w.job = null; return w; }, () => { w.job = null; return w; }));
// 足りない絵の読み直し。いま使っている物はそのままにして、読めたら、出ている絵を描き直す(「武器を見せる」と同じ合図)
const beatQuestWearAgain = (w) => {
  const q = BEAT_QUEST_WEAR_LACK.get(w.id); if (!q || q.got === null || w.again || Date.now() - q.at < 4000) return;
  w.again = beatQuestWearLoad(w).then((ok) => { w.again = null; if (!ok) return; w.job = Promise.resolve(w); const v = { ...beatQuestWieldSee() }; BEAT_QUEST_WIELD_SEE.subs.forEach((f) => f(v)); }, () => { w.again = null; });
};
// 技の舞台で使えるか。入口や選ぶ画面で焼けているのがふつう。戦いを開いてすぐの1回目で間に合わない時は、場面を待たせずに、その1回だけ装備なしで出す(焼く方は続ける)
const beatQuestWearSoon = async (m) => {
  const w = m.wear, all = beatQuestWearReady(w).then(() => (w.gear ? beatQuestWearDressed(w, m.arm ? m.arm.form : '').then(() => beatQuestWearAfter(w, beatQuestWearAfterSrc(w.sp))).then(() => true) : false)).catch(() => false);
  const ok = await Promise.race([all, new Promise((done) => setTimeout(done, 1500, false))]); if (ok && m.arm) m.arm.wear = w; return ok;
};
// 焼く1枚の注文。武器の注文 arm(無ければ null)に、装備を足す
const beatQuestWearLook = (m, arm) => { const w = beatQuestWearOf(m); return w ? { ...(arm || { sp: m.sp, bare: true, key: '' }), wear: w, look: `${arm ? arm.key : ''}!${w.key}` } : arm; };

// ── 画面へ出す絵 ──
// 高い仮面を着けた時に、体の大きさを決める高さ(足もとから・体の絵の1辺 = 1)。いつもの余白の所まで。高い仮面でない時は 0
const beatQuestWearLid = (w, iw, z, y0, W) => { const K = w && BEAT_QUEST_WEAR_KIDS[w.sp], M = K ? beatQuestWearRoom(iw, K) : 0; return K && K.tall && (K.tall['chest-mask'] || {})[w.ranks['chest-mask']] > M ? 1.005 - (y0 - M * z) / W : 0; };
// 武器を持たない時の1枚(回りの空きは、武器を持つ絵 BEAT_QUEST_GRIP.onBody と同じ)
const beatQuestWearBody = async (cv, arm, src) => {
  const base = await msxFxLoadImg(src); if (!cv || !base) return null;
  const W = cv.width, iw = base.naturalWidth, ih = base.naturalHeight, d = (typeof monsterArtScaleOf === 'function' && monsterArtScaleOf(arm.sp, src, 'object-contain', null)) || { scale: 1, tx: 0, ty: 0 }, z = W / Math.max(iw, ih) * d.scale, x0 = W / 2 + d.tx * W - iw * z / 2, y0 = W / 2 + d.ty * W - ih * z / 2, body = (x) => x.drawImage(cv, 0, 0);
  let draw = async (g) => { if (!(await beatQuestWearStillSafe(arm, g, body, () => {}, iw, ih, z, x0, y0))) body(g); };
  if (isMonsterAfterArt(arm.sp, src) && beatQuestWearAfterSrc(arm.sp)) { await beatQuestWearReady(arm.wear); const L = await beatQuestWearAfter(arm.wear, src); draw = (g) => { if (!L) { body(g); return; } g.translate(x0, y0); g.scale(z, z); beatQuestWearAfterPut(g, L, () => { g.save(); g.scale(1 / z, 1 / z); g.translate(-x0, -y0); body(g); g.restore(); }); }; } // 変身後の姿
  const out = beatQuestGripSheet(await beatQuestGripFrame(W, draw), beatQuestWearLid(arm.wear, iw, z, y0, W)); await draw(out.getContext('2d')); return out;
};
// 体の後ろへ回る分(マントの背中側・背負う物)だけの1枚。W … 体の絵の大きさ・F … 重ねる先の1枚の枠(beatQuestGripFrame と同じ形)。無ければ null。体を切り分けて動かす場面(39-beat-quest-combo-stage.jsx)が、体の下へ敷く
const beatQuestWearRear = async (w, W, F) => {
  const src = ALL_PLAYER_MONSTERS[w.sp].imgUrl, base = await msxFxLoadImg(src); if (!base) return null; let out = null;
  const iw = base.naturalWidth, ih = base.naturalHeight, d = (typeof monsterArtScaleOf === 'function' && monsterArtScaleOf(w.sp, src, 'object-contain', null)) || { scale: 1, tx: 0, ty: 0 }, z = W / Math.max(iw, ih) * d.scale, g = beatQuestGripSheet(F).getContext('2d');
  await beatQuestWearStillSafe({ sp: w.sp, bare: true, wear: w }, g, (x) => { const s = beatQuestWearCv(96, 96, true); s.drawImage(x.canvas, 0, 0, 96, 96); if (s.getImageData(0, 0, 96, 96).data.some((v, i) => i % 4 === 3 && v > 24)) { const c = beatQuestWearCv(x.canvas.width, x.canvas.height); c.drawImage(x.canvas, 0, 0); out = c.canvas; } }, () => {}, iw, ih, z, W / 2 + d.tx * W - iw * z / 2, W / 2 + d.ty * W - ih * z / 2);
  g.canvas.width = 1; return out;
};
// 技の舞台を用意している間の1枚(体・武器・装備をまとめて)。box … 体の四角(絵に対する割合)。戻り値の url は、できるまで空
const BEAT_QUEST_WEAR_PREPS = new Map();
// 重ねるのに失敗しても、武器を持った体は残す: 描きかけを消して「装備なし」で返す(呼ぶ側が、体と武器だけを描く)
const beatQuestWearFail = (w) => { const q = w && BEAT_QUEST_WEAR_LACK.get(w.id); if (w && !(q && q.n >= 3)) BEAT_QUEST_WEAR_LACK.set(w.id, { n: q ? q.n : 0, got: -1, at: Date.now() }); }; // 次に開いた時にやり直す(3回まで)
const beatQuestWearStillSafe = async (arm, x, ...rest) => { const m = x.getTransform(); try { return await beatQuestWearStill(arm, x, ...rest); } catch (_) { beatQuestWearFail(arm.wear); x.canvas.width = x.canvas.width; /* 描きかけと筆の設定を全部消す */ x.setTransform(m); return false; } };
const beatQuestWearStageSafe = async (f, stand, t, m, list) => { const n = list.length; try { await beatQuestWearStage(f, stand, t, m, list); } catch (_) { beatQuestWearFail(m.wear); f.wear = null; list.length = n; } };
const beatQuestWearSideSafe = (...at) => { try { return beatQuestWearSide(...at); } catch (_) { return null; } };
const beatQuestWearPrep = (m, arm, box, done, src) => {
  const w = beatQuestWearOf(m); if (!w) return null;
  const key = `${w.key}|${arm ? arm.key : ''}|${src}`, C = BEAT_QUEST_WEAR_PREPS; let v = C.get(key); if (v) return v;
  C.set(key, v = { url: '' }); const lose = () => { if (C.get(key) === v) C.delete(key); }; /* 読めない・体が空。控えに残さず、次に出す時に作り直す */ while (C.size > 8) { const [k0, v0] = C.entries().next().value; C.delete(k0); if (v0.url) URL.revokeObjectURL(v0.url); }
  Promise.all([msxFxLoadImg(src || msaStandSrc(m.sp)), arm ? BEAT_QUEST_WIELD.img(arm.art) : null, beatQuestWearReady(w)]).then(async ([im, wim]) => {
    if (!im || !w.gear || (arm && !wim) || !SURE_ART.inked(im)) { lose(); return; }
    const back = src && isMonsterAfterArt(w.sp, src) ? await beatQuestWearAfter(w, src) : null; if (src && isMonsterAfterArt(w.sp, src) && !back) return;
    const iw = back ? back.W : w.base.naturalWidth, ih = back ? back.H : w.base.naturalHeight, p = Math.round(iw * BEAT_QUEST_GRIP_PAD), K = arm && beatQuestGripKid(arm.sp, arm.form), k = K ? 420 / K.box[3] : 0.6, hold = arm && { ...arm, wear: w };
    const o = K && beatQuestGripBake(im, arm.sp, arm.form, BEAT_QUEST_GRIP.parts(im, wim, hold, k), k), under = K && beatQuestGripCuts(K) ? beatQuestGripUnder(im, arm.sp, k, arm.form) : im, pic = (x) => { if (o) x.drawImage(o.cv, K.box[0] + o.x * K.box[2], K.box[1] + o.y * K.box[3], o.w * K.box[2], o.h * K.box[3]); }; if (under !== im && beatQuestGripBare(under, arm.sp, arm.form)) { lose(); return; }
    let on = true; const draw = async (g) => { if (back) beatQuestWearAfterPut(g, back, () => g.drawImage(im, 0, 0, iw, ih)); else on = await beatQuestWearStillSafe(hold || { sp: m.sp, bare: true, wear: w }, g, (x) => x.drawImage(under, 0, 0, iw, ih), pic, iw, ih, 1, 0, 0) && on; };
    const V = await beatQuestGripRoom(iw, ih, [p, p, p, p], draw, pic, k), [pl, pt, pr, pb] = V ? V.map((v) => (v > p ? p + Math.ceil((v - p) * k) / k : p)) : [p, p, p, p] /* はみ出す辺だけ広げる */, g = beatQuestWearCv(Math.round((iw + pl + pr) * k), Math.round((ih + pt + pb) * k));
    g.scale(k, k); g.translate(pl, pt); g.imageSmoothingQuality = 'high'; await draw(g); if (!on) return;
    const [l, a, r, b] = box, bw = (r - l) * iw, bh = (b - a) * ih, bl = SURE_ART.inked(g.canvas) && await new Promise((ok) => g.canvas.toBlob(ok)); g.canvas.width = 1; if (!bl) lose();
    if (bl && C.get(key) === v) { Object.assign(v, { x: (-pl - l * iw) / bw, y: (-pt - a * ih) / bh, w: (iw + pl + pr) / bw, h: (ih + pt + pb) / bh, url: URL.createObjectURL(bl) }); if (done) done(); }
  }).catch(lose);
  return v;
};
// 本体の差し込み口(39-beat-quest-wield-grip.jsx)へ入れる。印が切なら入れない
if (BEAT_QUEST_WEAR_ON && typeof BEAT_QUEST_WEAR_IN === 'object') Object.assign(BEAT_QUEST_WEAR_IN, { area: BEAT_QUEST_WEAR_AREA, size: beatQuestWearSize,
  lid: beatQuestWearLid, has: (sp) => Object.hasOwn(BEAT_QUEST_WEAR_KIDS, sp), begin: beatQuestWearBegin, of: beatQuestWearOf, ready: beatQuestWearReady, soon: beatQuestWearSoon, look: beatQuestWearLook, body: beatQuestWearBody, rear: beatQuestWearRear, prep: beatQuestWearPrep, Panel: BeatQuestWearPanel,
  still: beatQuestWearStillSafe, stage: beatQuestWearStageSafe, side: beatQuestWearSideSafe, tail: beatQuestWearTail,
});
