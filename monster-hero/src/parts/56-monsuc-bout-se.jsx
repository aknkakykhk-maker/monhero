// ==================================================
// モンサクの新しい試合の音(2026-12-23 社長「この形で広げる」「(43の技を聞いて)このまま」)
//   ★公開の印 RELEASE_FLAGS.monsucBoutNew の後ろ。偽のあいだは何も鳴らさず、何も読まない。公開中の試合の音(56-monsuc-btfx.jsx の MSB_SE)には触らない
//   技の名前 → 音・ずらす時刻・大きさの表は data/monsuc-bout-se.json(起動時には読まない。新しい試合を開いた時に open で読む)
//   表と音の作り方: tools/art-sources/battle-se/README.md(枝 claude/battle-se-layers)
//   音は SuccessSound.seFileHandle(表の画面の音。音量・消音の設定がそのまま効く)で鳴らす。絵に合わせるので now:true
//
//   MonsucBoutSe.open(['もちき', …]).then(…)   試合を開いた時。出る技の分だけ音を先に読む
//   const h = MonsucBoutSe.move(q)              1行の始まりに1回。q は sound-times.json の1行と同じ形(行の始まりからの ms・画面の速さを掛けた後の値)
//       { name, gather, release, hit, multi:[…], sustainEnd, blast, down, stick:[…], cut, res:'hit'|'guard'|'evade', crit, fin, big, body:'rock'|'soft'(とどめで落ちる側の体), fam:'tiger'(攻め手の種類。絵の側の MSX_FX_FAMILY の値), 作り込んだ技はその瞬間の名前も(stance: 170、何回も起きる物は run: [180, 400]) }
//     h.stop() … 押してとばした・画面を離れた時。鳴っている音と、これから鳴る音を止める
//   MonsucBoutSe.etc('hop')                     技のほかの音(step-mochi step-rock fight hop land guardSet blow fall charge ko win …。表の etc の名前)
//   MonsucBoutSe.crowd(true / false)            観客のざわめきを敷く / 止める
//   MonsucBoutSe.close()                        試合を閉じた時。全部止める
// ==================================================
const MonsucBoutSe = (() => {
  const TABLE_URL = 'data/monsuc-bout-se.json';
  const BED_MS = 9960, BED_DB = -17;   // ざわめきは10秒で頭と終わりがつながる音。敷く大きさは見本と同じ釣り合い
  const live = new Set();              // 止められるように控える(鳴り終わっても止めて害はない)
  const turn = new Map();              // {n} の音は、鳴らすたびに 1・2 を替える
  let table = null, loading = null, bedOn = false, bed = null;
  const on = () => { try { return typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monsucBoutNew === true; } catch (_) { return false; } };
  const src = (name) => { const [a, b] = String(name).split(':'); return `audio/se-${b ? `${a}-${b}` : `mb-${a}`}.mp3`; };
  const num = (v) => (Number.isFinite(v) ? v : null);
  const load = () => {
    if (table) return Promise.resolve(table);
    if (!loading) loading = fetch(TABLE_URL).then((r) => { if (!r.ok) throw Error(); return r.json(); }).then((t) => { if (!t || !Array.isArray(t.rows) || !t.tech) throw Error(); table = t; return t; }).catch(() => { loading = null; return null; });   // 読めなければ音なしで進む。次に開いた時にまた読む
    return loading;
  };
  // 同じ名前の技を、ちがう種類の子が持つ時は「種類/名前」の行がある(tiger/体当たり)。無ければ名前だけで引く
  const rowOf = (name, fam) => { const x = table && ((fam && table.tech[`${fam}/${name}`]) || table.tech[name]); return x ? { go: table.rows[x[0]][0], land: table.rows[x[0]][1], db: x[1] || 0, crit: Number.isFinite(x[2]) ? x[2] : table.critLandDb } : null; };
  // 1本鳴らす。at … 今から何ミリ秒あと / until … ここで止める(溜めは放つ時・光線は消える時)
  const one = (h, name, at, db, until) => {
    const x = { dead: false, timers: [], player: null };
    x.stop = (sec) => { if (x.dead) return; x.dead = true; x.timers.forEach(clearTimeout); h.delete(x); if (x.player) { try { x.player.stop(sec); } catch (_) { /* もう終わっている */ } } };
    const start = () => {
      if (x.dead || typeof SuccessSound === 'undefined' || !SuccessSound || !SuccessSound.seFileHandle) return;
      SuccessSound.seFileHandle(src(name), { db, now: true, wanted: () => !x.dead }).then((p) => { if (!p) return; if (x.dead) p.stop(0); else x.player = p; });
    };
    h.add(x);
    if (at > 0) x.timers.push(setTimeout(start, at)); else start();
    if (until != null) x.timers.push(setTimeout(() => x.stop(0.03), Math.max(0, until)));
    else x.timers.push(setTimeout(() => h.delete(x), Math.max(0, at) + 6000));
    return x;
  };
  const named = (name, i) => {
    if (name.includes('{m}')) return name.replace('{m}', String((i % 3) + 1));
    if (!name.includes('{n}')) return name;
    const c = turn.get(name) || 0; turn.set(name, c + 1); return name.replace('{n}', String((c % 2) + 1));
  };
  // 表の行を、この1手の時刻へ置く
  const lay = (h, q, rows, db) => (rows || []).forEach(([at, name, off, d]) => {
    const hit = num(q.hit), multi = hit == null ? [] : (Array.isArray(q.multi) && q.multi.length ? q.multi : [0]).map((v) => hit + v);
    // 作り込んだ技の瞬間は、1手の行に「名前: 時刻」でそのまま入ってくる(stance: 170, roll1: 1264)。marks: { 名前: 当たりを 0 とした ms } でもよい。◯◯End があれば、そこで音を止める
    const marks = hit != null && q.marks && typeof q.marks === 'object' ? q.marks : {}, own = ['hit', 'multi', 'mid', 'last'].includes(at) ? [] : [].concat(marks[at] == null ? [] : marks[at]).filter((v) => Number.isFinite(v)).map((v) => hit + v), end = num(marks[`${at}End`]) != null ? hit + marks[`${at}End`] : num(q[`${at}End`]);
    const times = own.length ? own : at === 'multi' ? multi : at === 'mid' ? multi.slice(0, -1) : at === 'last' ? multi.slice(-1)
      : at === 'stick' ? (q.stick || []).filter((_, i) => i === 0 || i === 2)
      : at === 'down' && num(q.down) == null ? (hit == null ? [] : [hit + 800]) : [].concat(q[at]).filter((v) => Number.isFinite(v));
    times.forEach((t, i) => {
      const until = at === 'gather' ? num(q.release) : name.startsWith('cannon-fire') && num(q.sustainEnd) != null ? q.sustainEnd + 60 : end;
      one(h, named(name, i), t + off, db + d - (at === 'stick' ? 5 * i : 0), until);
    });
  });
  const stopAll = (h, sec) => [...h].forEach((x) => x.stop(sec));
  const bedStart = (at) => { if (bed) bed.stop(0.05); bed = one(live, 'crowd-bed', at || 0, BED_DB, null); bed.timers.push(setTimeout(() => { if (bedOn) bedStart(0); }, (at || 0) + BED_MS)); };
  const crowd = (v) => { if (!!v === bedOn) return; bedOn = !!v && on(); if (bedOn) bedStart(0); else if (bed) { bed.stop(0.4); bed = null; } };
  const move = (q) => {
    const h = new Set(), handle = { stop: (sec = 0.12) => { stopAll(h, sec); live.delete(handle); } };
    const row = on() && q ? rowOf(q.name, q.fam) : null;
    if (!row) return handle;
    live.add(handle);
    const base = table.master, fin = q.fin ? (row.go.some((r) => r[1].startsWith('cannon-charge')) && table.fin.mochiTechs.includes(q.name) ? 'mochi' : 'any') : '';
    lay(h, q, row.go, base + row.db);
    if (q.big) lay(h, q, table.big, base);
    if (q.res === 'guard' || q.res === 'evade') { lay(h, q, table[q.res], base); return handle; }
    lay(h, q, row.land, base + row.db + (fin === 'any' ? table.finLandDb : fin || q.crit ? row.crit : 0));
    if (fin) { lay(h, q, table.fin[fin], base); lay(h, q, table.fin.down[q.body === 'rock' ? 'rock' : 'soft'], base); }
    else if (q.crit) lay(h, q, table.crit, base);
    // 会心ととどめは、放つ直前から当たりまで、ざわめきだけを引く
    if (bedOn && (q.crit || fin) && num(q.release) != null && num(q.hit) != null) { const x = { timers: [setTimeout(() => { if (bed) bed.stop(0.05); }, Math.max(0, q.release - 90)), setTimeout(() => { if (bedOn) bedStart(0); }, q.hit + 60)] }; x.stop = () => { x.timers.forEach(clearTimeout); h.delete(x); }; h.add(x); }
    return handle;
  };
  const etc = (key, at = 0) => { const e = on() && table ? table.etc[key] : null; return e ? one(live, named(e[0], 0), at, table.master + e[1], null) : null; };
  // names の技に要る音の名前(重なりなし)。どの試合でも使う物も含む
  const needOf = (names) => {
    const out = new Set(['crowd-bed']), add = (n) => { const k = n.includes('{m}') ? ['1', '2', '3'] : n.includes('{n}') ? ['1', '2'] : ['']; k.forEach((v) => out.add(n.replace(/\{[nm]\}/, v))); };
    const rows = (l) => l.forEach((r) => add(r[1]));
    names.forEach((n) => [n, ...Object.keys(table.tech).filter((k) => k.endsWith(`/${n}`))].forEach((k) => { const r = rowOf(k); if (r) { rows(r.go); rows(r.land); } }));
    ['guard', 'evade', 'crit', 'big'].forEach((k) => rows(table[k]));
    rows(table.fin.any); rows(table.fin.down.rock); rows(table.fin.down.soft); if (names.some((n) => table.fin.mochiTechs.includes(n))) rows(table.fin.mochi);
    Object.values(table.etc).forEach((e) => add(e[0]));
    return [...out];
  };
  const open = async (names) => { if (!on()) return false; const t = await load(); if (!t) return false; if (typeof SuccessSound !== 'undefined' && SuccessSound && SuccessSound.preloadFiles) SuccessSound.preloadFiles(needOf(Array.isArray(names) ? names : []).map(src)); return true; };
  const close = () => { bedOn = false; bed = null; [...live].forEach((x) => x.stop(0.12)); live.clear(); turn.clear(); };
  return { on, open, move, etc, crowd, close, needOf, src, live: () => live.size };
})();
